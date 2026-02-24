from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
import aiofiles
import tempfile
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAISpeechToText
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT and Password Settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 30
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI(title="Lees is Duidelik API")
api_router = APIRouter(prefix="/api")

# Grade to WPM mapping (20 WPM per grade level)
GRADE_WPM = {1: 20, 2: 40, 3: 60, 4: 80, 5: 100, 6: 120, 7: 140}

# Stripe packages
PACKAGES = {
    "monthly": {"amount": 100.00, "currency": "zar", "description": "Maandelikse Subskripsie - R100"},
    "once_off": {"amount": 399.00, "currency": "zar", "description": "Eenmalige Betaling - R399"}
}

# Pydantic Models
class UserBase(BaseModel):
    model_config = ConfigDict(extra="ignore")

class AdminCreate(BaseModel):
    email: str
    password: str

class LearnerCreate(BaseModel):
    name: str
    surname: str
    grade: int = Field(ge=1, le=7)
    parent_permission: bool
    username: str
    password: str
    invitation_code: str

class InvitationCodeCreate(BaseModel):
    note: Optional[str] = None

class LearnerLogin(BaseModel):
    username: str
    password: str

class AdminLogin(BaseModel):
    email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user_type: str
    user_id: str

class TextCreate(BaseModel):
    title: str
    content: str
    grade_level: int = Field(ge=1, le=7)
    text_type: str  # comprehension, reading, spelling, listening
    questions: Optional[List[Dict[str, Any]]] = None  # List of questions with answers
    audio_url: Optional[str] = None  # URL for admin-recorded audio (listening/spelling)

class QuestionCreate(BaseModel):
    question_text: str
    question_type: str  # multiple_choice, typed
    options: Optional[List[str]] = None  # For multiple choice
    correct_answer: str
    points: int = 10

class TextGenerateRequest(BaseModel):
    grade_level: int = Field(ge=1, le=7)
    text_type: str
    topic: Optional[str] = None

class ReadingTestResult(BaseModel):
    words_read: int
    time_seconds: float
    errors: int

class ExerciseSubmission(BaseModel):
    exercise_id: str
    answers: List[Dict[str, Any]]  # List of {question_id, answer} pairs
    time_seconds: Optional[float] = None

class NotificationCreate(BaseModel):
    learner_id: str
    message_type: str  # progress_report, billing, custom
    custom_message: Optional[str] = None

class LearnerUpdate(BaseModel):
    parent_email: Optional[str] = None
    parent_whatsapp: Optional[str] = None
    parent_phone: Optional[str] = None

class ParentLinkCreate(BaseModel):
    learner_id: str

class ParentOTPRequest(BaseModel):
    whatsapp_number: str
    parent_token: str

class ParentOTPVerify(BaseModel):
    whatsapp_number: str
    otp: str
    parent_token: str

class AudioAnalysisResult(BaseModel):
    transcription: str
    word_count: int
    wpm: float
    errors: List[str]

class ProgressResponse(BaseModel):
    learner_id: str
    current_level: int
    exercises_completed: int
    average_score: float
    reading_wpm: float
    
class PaymentRequest(BaseModel):
    package_id: str
    origin_url: str

class SchoolRegistration(BaseModel):
    school_name: str
    contact_person: str
    contact_email: str
    contact_whatsapp: str
    contact_phone: Optional[str] = None
    principal_contact: Optional[str] = None
    school_email: Optional[str] = None
    learner_count: int = 10

class SchoolCodeCreate(BaseModel):
    school_id: str
    max_uses: int = 100
    note: Optional[str] = None

# Helper Functions
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        user_type = payload.get("user_type")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Ongeldige token")
        return {"user_id": user_id, "user_type": user_type}
    except JWTError:
        raise HTTPException(status_code=401, detail="Ongeldige token")

async def check_subscription(learner_id: str) -> dict:
    """Check if learner has active subscription or is in trial period"""
    learner = await db.learners.find_one({"id": learner_id}, {"_id": 0})
    if not learner:
        return {"active": False, "reason": "Leerder nie gevind nie"}
    
    created_at = datetime.fromisoformat(learner["created_at"]) if isinstance(learner["created_at"], str) else learner["created_at"]
    trial_end = created_at + timedelta(days=7)
    now = datetime.now(timezone.utc)
    
    # Check if in trial period
    if now < trial_end:
        days_left = (trial_end - now).days
        return {"active": True, "type": "trial", "days_left": days_left}
    
    # Check for active payment
    payment = await db.payment_transactions.find_one(
        {"user_id": learner_id, "payment_status": "paid"},
        {"_id": 0}
    )
    
    if payment:
        if payment.get("package_id") == "once_off":
            return {"active": True, "type": "lifetime"}
        elif payment.get("package_id") == "monthly":
            payment_date = datetime.fromisoformat(payment["updated_at"]) if isinstance(payment["updated_at"], str) else payment["updated_at"]
            if now < payment_date + timedelta(days=30):
                days_left = (payment_date + timedelta(days=30) - now).days
                return {"active": True, "type": "monthly", "days_left": days_left}
    
    return {"active": False, "reason": "Subskripsie vereis"}

# Auth Routes
@api_router.post("/auth/admin/login", response_model=TokenResponse)
async def admin_login(login: AdminLogin):
    admin_email = os.environ.get('ADMIN_EMAIL')
    admin_password = os.environ.get('ADMIN_PASSWORD')
    
    if login.email == admin_email and login.password == admin_password:
        token = create_access_token({"sub": "admin", "user_type": "admin"})
        return TokenResponse(access_token=token, token_type="bearer", user_type="admin", user_id="admin")
    
    raise HTTPException(status_code=401, detail="Ongeldige aanmeldbesonderhede")

@api_router.post("/auth/learner/register", response_model=TokenResponse)
async def register_learner(learner: LearnerCreate):
    if not learner.parent_permission:
        raise HTTPException(status_code=400, detail="Ouer toestemming is nodig")
    
    school_id = None
    school_name = None
    
    # Check if it's a school code (starts with SCH-)
    if learner.invitation_code.startswith("SCH-"):
        school_code = await db.school_codes.find_one({"code": learner.invitation_code})
        if not school_code:
            raise HTTPException(status_code=400, detail="Ongeldige skoolkode")
        if school_code["uses"] >= school_code["max_uses"]:
            raise HTTPException(status_code=400, detail="Skoolkode het maksimum gebruik bereik")
        school_id = school_code["school_id"]
        school_name = school_code["school_name"]
    else:
        # Validate regular invitation code
        invitation = await db.invitation_codes.find_one({"code": learner.invitation_code, "used": False})
        if not invitation:
            raise HTTPException(status_code=400, detail="Ongeldige of gebruikte uitnodigingskode")
    
    existing = await db.learners.find_one({"username": learner.username})
    if existing:
        raise HTTPException(status_code=400, detail="Gebruikersnaam bestaan reeds")
    
    learner_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Mark invitation code as used (for regular codes) or increment uses (for school codes)
    if learner.invitation_code.startswith("SCH-"):
        await db.school_codes.update_one(
            {"code": learner.invitation_code},
            {"$inc": {"uses": 1}}
        )
    else:
        await db.invitation_codes.update_one(
            {"code": learner.invitation_code},
            {"$set": {"used": True, "used_by": learner_id, "used_at": now}}
        )
    
    learner_doc = {
        "id": learner_id,
        "name": learner.name,
        "surname": learner.surname,
        "grade": learner.grade,
        "username": learner.username,
        "password_hash": get_password_hash(learner.password),
        "parent_permission": learner.parent_permission,
        "current_reading_level": learner.grade,
        "invitation_code": learner.invitation_code,
        "school_id": school_id,
        "school_name": school_name,
        "created_at": now,
        "updated_at": now
    }
    
    await db.learners.insert_one(learner_doc)
    token = create_access_token({"sub": learner_id, "user_type": "learner"})
    return TokenResponse(access_token=token, token_type="bearer", user_type="learner", user_id=learner_id)

@api_router.post("/auth/learner/login", response_model=TokenResponse)
async def login_learner(login: LearnerLogin):
    learner = await db.learners.find_one({"username": login.username})
    if not learner or not verify_password(login.password, learner["password_hash"]):
        raise HTTPException(status_code=401, detail="Ongeldige aanmeldbesonderhede")
    
    token = create_access_token({"sub": learner["id"], "user_type": "learner"})
    return TokenResponse(access_token=token, token_type="bearer", user_type="learner", user_id=learner["id"])

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] == "admin":
        return {"user_type": "admin", "email": os.environ.get('ADMIN_EMAIL')}
    
    learner = await db.learners.find_one({"id": current_user["user_id"]}, {"_id": 0, "password_hash": 0})
    if not learner:
        raise HTTPException(status_code=404, detail="Leerder nie gevind nie")
    
    subscription = await check_subscription(current_user["user_id"])
    learner["subscription"] = subscription
    return learner

# Text Management Routes
@api_router.post("/texts")
async def create_text(text: TextCreate, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    text_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Process questions if provided
    processed_questions = []
    if text.questions:
        for i, q in enumerate(text.questions):
            processed_questions.append({
                "id": str(uuid.uuid4()),
                "question_text": q.get("question_text", ""),
                "question_type": q.get("question_type", "typed"),  # multiple_choice or typed
                "options": q.get("options", []),
                "correct_answer": q.get("correct_answer", ""),
                "points": q.get("points", 10),
                "order": i + 1
            })
    
    text_doc = {
        "id": text_id,
        "title": text.title,
        "content": text.content,
        "grade_level": text.grade_level,
        "text_type": text.text_type,
        "questions": processed_questions,
        "audio_url": text.audio_url,
        "is_ai_generated": False,
        "created_at": now
    }
    
    await db.texts.insert_one(text_doc)
    return {"id": text_id, "message": "Teks suksesvol geskep"}

@api_router.post("/texts/generate")
async def generate_text(request: TextGenerateRequest, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    
    prompts = {
        "comprehension": f"""Skryf 'n kort Afrikaanse leesstuk vir Graad {request.grade_level} leerders (ongeveer {GRADE_WPM[request.grade_level]} woorde).
Onderwerp: {request.topic or 'enige gepaste onderwerp vir kinders'}.
Die teks moet eenvoudig en ouderdomsgepas wees.
Sluit ook 5 begripstoetsvrae in met antwoorde.
Formaat:
TEKS:
[die leesstuk]

VRAE:
1. [vraag]
Antwoord: [antwoord]
...""",
        "reading": f"""Skryf 'n kort Afrikaanse leesstuk vir Graad {request.grade_level} leerders (ongeveer {GRADE_WPM[request.grade_level]} woorde).
Onderwerp: {request.topic or 'enige gepaste onderwerp vir kinders'}.
Die teks moet maklik wees om hardop te lees met duidelike sinstrukture.""",
        "spelling": f"""Skep 'n lys van 20 Afrikaanse spelwoorde vir Graad {request.grade_level} leerders.
Die woorde moet ouderdomsgepas wees en progressief moeiliker word.
Formaat:
1. [woord] - [kort definisie]
2. ..."""
    }
    
    chat = LlmChat(
        api_key=api_key,
        session_id=str(uuid.uuid4()),
        system_message="Jy is 'n Afrikaanse onderwys-assistent wat help om leermateriaal vir kinders te skep."
    ).with_model("openai", "gpt-5.2")
    
    response = await chat.send_message(UserMessage(text=prompts.get(request.text_type, prompts["reading"])))
    
    text_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    text_doc = {
        "id": text_id,
        "title": f"AI Gegenereer - Graad {request.grade_level} {request.text_type}",
        "content": response,
        "grade_level": request.grade_level,
        "text_type": request.text_type,
        "is_ai_generated": True,
        "topic": request.topic,
        "created_at": now
    }
    
    await db.texts.insert_one(text_doc)
    return {"id": text_id, "content": response, "message": "Teks suksesvol gegenereer"}

@api_router.get("/texts")
async def get_texts(grade_level: Optional[int] = None, text_type: Optional[str] = None):
    query = {}
    if grade_level:
        query["grade_level"] = grade_level
    if text_type:
        query["text_type"] = text_type
    
    texts = await db.texts.find(query, {"_id": 0}).to_list(100)
    return texts

@api_router.get("/texts/{text_id}")
async def get_text(text_id: str):
    text = await db.texts.find_one({"id": text_id}, {"_id": 0})
    if not text:
        raise HTTPException(status_code=404, detail="Teks nie gevind nie")
    return text

@api_router.delete("/texts/{text_id}")
async def delete_text(text_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    result = await db.texts.delete_one({"id": text_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Teks nie gevind nie")
    return {"message": "Teks suksesvol verwyder"}

# Audio Upload Routes (for admin listening tests)
@api_router.post("/audio/upload")
async def upload_audio(
    file: UploadFile = File(...),
    text_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    audio_id = str(uuid.uuid4())
    upload_dir = ROOT_DIR / "uploads" / "audio"
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_ext = file.filename.split(".")[-1] if file.filename else "mp3"
    file_path = upload_dir / f"{audio_id}.{file_ext}"
    
    async with aiofiles.open(file_path, 'wb') as out_file:
        content = await file.read()
        await out_file.write(content)
    
    now = datetime.now(timezone.utc).isoformat()
    audio_doc = {
        "id": audio_id,
        "filename": file.filename,
        "file_path": str(file_path),
        "text_id": text_id,
        "created_at": now
    }
    
    await db.listening_audio.insert_one(audio_doc)
    return {"id": audio_id, "message": "Oudio suksesvol opgelaai"}

@api_router.get("/audio")
async def get_audio_files(current_user: dict = Depends(get_current_user)):
    audio_files = await db.listening_audio.find({}, {"_id": 0}).to_list(100)
    return audio_files

# Invitation Code Management
@api_router.post("/invitations/generate")
async def generate_invitation_code(data: InvitationCodeCreate, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    # Generate a simple 8-character code
    import random
    import string
    code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
    
    now = datetime.now(timezone.utc).isoformat()
    invitation_doc = {
        "id": str(uuid.uuid4()),
        "code": code,
        "note": data.note,
        "used": False,
        "used_by": None,
        "created_at": now
    }
    
    await db.invitation_codes.insert_one(invitation_doc)
    return {"code": code, "message": "Uitnodigingskode geskep"}

@api_router.get("/invitations")
async def get_invitation_codes(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    invitations = await db.invitation_codes.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return invitations

@api_router.delete("/invitations/{code}")
async def delete_invitation_code(code: str, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    result = await db.invitation_codes.delete_one({"code": code, "used": False})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Kode nie gevind of reeds gebruik")
    return {"message": "Kode verwyder"}

# School Registration Routes
@api_router.post("/schools/register")
async def register_school(school: SchoolRegistration):
    """Register a school for bulk learner registration"""
    school_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    school_doc = {
        "id": school_id,
        "school_name": school.school_name,
        "contact_person": school.contact_person,
        "contact_email": school.contact_email,
        "contact_whatsapp": school.contact_whatsapp,
        "contact_phone": school.contact_phone,
        "principal_contact": school.principal_contact,
        "school_email": school.school_email,
        "learner_count": school.learner_count,
        "status": "pending",  # pending, approved, rejected
        "school_code": None,
        "created_at": now,
        "updated_at": now
    }
    
    await db.schools.insert_one(school_doc)
    return {"id": school_id, "message": "Skool registrasie ontvang"}

@api_router.get("/schools")
async def get_schools(current_user: dict = Depends(get_current_user)):
    """Get all registered schools (admin only)"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    schools = await db.schools.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return schools

@api_router.post("/schools/{school_id}/generate-code")
async def generate_school_code(school_id: str, data: SchoolCodeCreate, current_user: dict = Depends(get_current_user)):
    """Generate a school code that allows multiple learners to register"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    # Check if school exists
    school = await db.schools.find_one({"id": school_id}, {"_id": 0})
    if not school:
        raise HTTPException(status_code=404, detail="Skool nie gevind nie")
    
    # Generate a unique school code (starts with SCH-)
    import random
    import string
    code = 'SCH-' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
    
    now = datetime.now(timezone.utc).isoformat()
    school_code_doc = {
        "id": str(uuid.uuid4()),
        "code": code,
        "school_id": school_id,
        "school_name": school["school_name"],
        "max_uses": data.max_uses,
        "uses": 0,
        "note": data.note,
        "created_at": now
    }
    
    await db.school_codes.insert_one(school_code_doc)
    
    # Update school with the code
    await db.schools.update_one(
        {"id": school_id},
        {"$set": {"school_code": code, "status": "approved", "updated_at": now}}
    )
    
    return {"code": code, "max_uses": data.max_uses, "message": "Skoolkode geskep"}

@api_router.get("/school-codes")
async def get_school_codes(current_user: dict = Depends(get_current_user)):
    """Get all school codes (admin only)"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    codes = await db.school_codes.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return codes

# Reading Level Test
@api_router.post("/reading-test/submit")
async def submit_reading_test(result: ReadingTestResult, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "learner":
        raise HTTPException(status_code=403, detail="Slegs leerders")
    
    wpm = (result.words_read / result.time_seconds) * 60 if result.time_seconds > 0 else 0
    
    # Determine reading level based on WPM
    determined_level = 1
    for grade, required_wpm in GRADE_WPM.items():
        if wpm >= required_wpm:
            determined_level = grade
    
    # Update learner's reading level
    await db.learners.update_one(
        {"id": current_user["user_id"]},
        {"$set": {"current_reading_level": determined_level, "initial_wpm": wpm, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {
        "wpm": round(wpm, 1),
        "determined_level": determined_level,
        "message": f"Jou leesvlak is Graad {determined_level}"
    }

# Audio Analysis for Reading Aloud
@api_router.post("/reading-aloud/analyze")
async def analyze_reading(
    file: UploadFile = File(...),
    text_id: str = None,
    expected_text: str = None,
    current_user: dict = Depends(get_current_user)
):
    if current_user["user_type"] != "learner":
        raise HTTPException(status_code=403, detail="Slegs leerders")
    
    # Check subscription
    subscription = await check_subscription(current_user["user_id"])
    if not subscription["active"]:
        raise HTTPException(status_code=402, detail=subscription.get("reason", "Subskripsie vereis"))
    
    api_key = os.environ.get('EMERGENT_LLM_KEY')
    stt = OpenAISpeechToText(api_key=api_key)
    
    # Save uploaded file temporarily
    with tempfile.NamedTemporaryFile(delete=False, suffix=f".{file.filename.split('.')[-1]}") as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name
    
    try:
        with open(tmp_path, "rb") as audio_file:
            response = await stt.transcribe(
                file=audio_file,
                model="whisper-1",
                language="af",
                response_format="verbose_json",
                timestamp_granularities=["word"]
            )
        
        transcription = response.text
        duration = response.duration if hasattr(response, 'duration') else 60
        word_count = len(transcription.split())
        wpm = (word_count / duration) * 60 if duration > 0 else 0
        
        # Compare with expected text to find errors
        errors = []
        if expected_text:
            expected_words = expected_text.lower().split()
            transcribed_words = transcription.lower().split()
            for i, word in enumerate(expected_words):
                if i >= len(transcribed_words) or transcribed_words[i] != word:
                    errors.append(f"Woord {i+1}: verwag '{word}'")
        
        # Save exercise result
        exercise_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        
        exercise_doc = {
            "id": exercise_id,
            "learner_id": current_user["user_id"],
            "exercise_type": "reading_aloud",
            "text_id": text_id,
            "transcription": transcription,
            "wpm": wpm,
            "word_count": word_count,
            "errors": errors,
            "score": max(0, 100 - (len(errors) * 5)),
            "created_at": now
        }
        
        await db.exercise_results.insert_one(exercise_doc)
        
        return AudioAnalysisResult(
            transcription=transcription,
            word_count=word_count,
            wpm=round(wpm, 1),
            errors=errors[:10]  # Limit to first 10 errors
        )
    finally:
        os.unlink(tmp_path)

# Exercise Routes
@api_router.get("/exercises/{exercise_type}")
async def get_exercises(exercise_type: str, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "learner":
        raise HTTPException(status_code=403, detail="Slegs leerders")
    
    # Check subscription
    subscription = await check_subscription(current_user["user_id"])
    if not subscription["active"]:
        raise HTTPException(status_code=402, detail=subscription.get("reason", "Subskripsie vereis"))
    
    learner = await db.learners.find_one({"id": current_user["user_id"]}, {"_id": 0})
    grade_level = learner.get("current_reading_level", 1)
    
    texts = await db.texts.find(
        {"grade_level": grade_level, "text_type": exercise_type},
        {"_id": 0}
    ).to_list(10)
    
    return {"exercises": texts, "grade_level": grade_level}

@api_router.post("/exercises/submit")
async def submit_exercise(submission: ExerciseSubmission, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "learner":
        raise HTTPException(status_code=403, detail="Slegs leerders")
    
    # Get the exercise/text to check answers against
    text = await db.texts.find_one({"id": submission.exercise_id}, {"_id": 0})
    
    exercise_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Auto-grade answers against correct answers
    total_points = 0
    earned_points = 0
    graded_answers = []
    
    if text and text.get("questions"):
        questions = {q["id"]: q for q in text["questions"]}
        
        for answer in submission.answers:
            q_id = answer.get("question_id")
            user_answer = answer.get("answer", "").strip().lower()
            
            if q_id in questions:
                question = questions[q_id]
                correct_answer = question.get("correct_answer", "").strip().lower()
                points = question.get("points", 10)
                total_points += points
                
                # Check if answer is correct
                is_correct = user_answer == correct_answer
                if is_correct:
                    earned_points += points
                
                graded_answers.append({
                    "question_id": q_id,
                    "user_answer": answer.get("answer"),
                    "correct_answer": question.get("correct_answer"),
                    "is_correct": is_correct,
                    "points_earned": points if is_correct else 0
                })
    else:
        # Fallback for old-style submissions
        total_points = len(submission.answers) * 20
        earned_points = len([a for a in submission.answers if isinstance(a, dict) and a.get("answer", "").strip()]) * 20
    
    score = round((earned_points / total_points * 100) if total_points > 0 else 0)
    
    exercise_doc = {
        "id": exercise_id,
        "learner_id": current_user["user_id"],
        "original_exercise_id": submission.exercise_id,
        "exercise_type": text.get("text_type") if text else "unknown",
        "answers": graded_answers if graded_answers else submission.answers,
        "score": score,
        "total_points": total_points,
        "earned_points": earned_points,
        "time_seconds": submission.time_seconds,
        "created_at": now
    }
    
    await db.exercise_results.insert_one(exercise_doc)
    
    return {
        "score": score, 
        "message": f"Jy het {score}% behaal!",
        "graded_answers": graded_answers,
        "total_points": total_points,
        "earned_points": earned_points
    }

# Progress Routes
@api_router.get("/progress")
async def get_progress(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] == "admin":
        raise HTTPException(status_code=403, detail="Gebruik /progress/all vir admin")
    
    learner = await db.learners.find_one({"id": current_user["user_id"]}, {"_id": 0, "password_hash": 0})
    if not learner:
        raise HTTPException(status_code=404, detail="Leerder nie gevind nie")
    
    results = await db.exercise_results.find({"learner_id": current_user["user_id"]}, {"_id": 0}).to_list(100)
    
    total_exercises = len(results)
    avg_score = sum(r.get("score", 0) for r in results) / total_exercises if total_exercises > 0 else 0
    reading_results = [r for r in results if r.get("exercise_type") == "reading_aloud"]
    avg_wpm = sum(r.get("wpm", 0) for r in reading_results) / len(reading_results) if reading_results else 0
    
    return {
        "learner": learner,
        "current_level": learner.get("current_reading_level", 1),
        "exercises_completed": total_exercises,
        "average_score": round(avg_score, 1),
        "reading_wpm": round(avg_wpm, 1),
        "recent_results": results[-10:]
    }

@api_router.get("/progress/all")
async def get_all_progress(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    learners = await db.learners.find({}, {"_id": 0, "password_hash": 0}).to_list(100)
    
    progress_list = []
    for learner in learners:
        results = await db.exercise_results.find({"learner_id": learner["id"]}, {"_id": 0}).to_list(100)
        total_exercises = len(results)
        avg_score = sum(r.get("score", 0) for r in results) / total_exercises if total_exercises > 0 else 0
        
        subscription = await check_subscription(learner["id"])
        
        progress_list.append({
            "learner": learner,
            "exercises_completed": total_exercises,
            "average_score": round(avg_score, 1),
            "subscription": subscription
        })
    
    return progress_list

# Individual Learner Routes (Admin)
@api_router.get("/learners/{learner_id}")
async def get_learner_detail(learner_id: str, current_user: dict = Depends(get_current_user)):
    """Get detailed learner info including contact details and full progress"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    learner = await db.learners.find_one({"id": learner_id}, {"_id": 0, "password_hash": 0})
    if not learner:
        raise HTTPException(status_code=404, detail="Leerder nie gevind nie")
    
    # Get all exercise results
    results = await db.exercise_results.find({"learner_id": learner_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Calculate stats
    total_exercises = len(results)
    avg_score = sum(r.get("score", 0) for r in results) / total_exercises if total_exercises > 0 else 0
    reading_results = [r for r in results if r.get("exercise_type") == "reading_aloud"]
    avg_wpm = sum(r.get("wpm", 0) for r in reading_results) / len(reading_results) if reading_results else 0
    
    # Group results by type
    results_by_type = {}
    for r in results:
        ex_type = r.get("exercise_type", "unknown")
        if ex_type not in results_by_type:
            results_by_type[ex_type] = []
        results_by_type[ex_type].append(r)
    
    subscription = await check_subscription(learner_id)
    
    return {
        "learner": learner,
        "subscription": subscription,
        "stats": {
            "exercises_completed": total_exercises,
            "average_score": round(avg_score, 1),
            "reading_wpm": round(avg_wpm, 1)
        },
        "results_by_type": results_by_type,
        "recent_results": results[:20]
    }

@api_router.put("/learners/{learner_id}")
async def update_learner(learner_id: str, data: LearnerUpdate, current_user: dict = Depends(get_current_user)):
    """Update learner contact details"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    update_data = {}
    if data.parent_email is not None:
        update_data["parent_email"] = data.parent_email
    if data.parent_whatsapp is not None:
        update_data["parent_whatsapp"] = data.parent_whatsapp
    if data.parent_phone is not None:
        update_data["parent_phone"] = data.parent_phone
    
    if update_data:
        update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
        await db.learners.update_one({"id": learner_id}, {"$set": update_data})
    
    return {"message": "Leerder besonderhede opgedateer"}

# Notification Generator Routes
@api_router.post("/notifications/generate")
async def generate_notification(data: NotificationCreate, current_user: dict = Depends(get_current_user)):
    """Generate WhatsApp message for admin to copy and send"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    learner = await db.learners.find_one({"id": data.learner_id}, {"_id": 0, "password_hash": 0})
    if not learner:
        raise HTTPException(status_code=404, detail="Leerder nie gevind nie")
    
    learner_name = f"{learner.get('name', '')} {learner.get('surname', '')}"
    subscription = await check_subscription(data.learner_id)
    
    # Get progress data
    results = await db.exercise_results.find({"learner_id": data.learner_id}, {"_id": 0}).to_list(100)
    total_exercises = len(results)
    avg_score = sum(r.get("score", 0) for r in results) / total_exercises if total_exercises > 0 else 0
    
    if data.message_type == "progress_report":
        message = f"""📚 *Lees is Duidelik - Vorderingsverslag*

Goeiedag!

Hier is {learner_name} se vorderingsverslag:

📊 *Statistieke:*
• Oefeninge voltooi: {total_exercises}
• Gemiddelde telling: {round(avg_score, 1)}%
• Leesvlak: Graad {learner.get('current_reading_level', 1)}

{'🌟 Goeie werk! Hou so aan!' if avg_score >= 70 else '💪 Ons moedig meer oefening aan.'}

Met vriendelike groete,
Lees is Duidelik"""
    
    elif data.message_type == "billing":
        sub_status = "aktief" if subscription.get("active") else "verval"
        days_left = subscription.get("days_left", 0)
        
        message = f"""💳 *Lees is Duidelik - Subskripsie Kennisgewing*

Goeiedag!

Hierdie is 'n vriendelike herinnering oor {learner_name} se subskripsie:

📋 *Status:* {sub_status.title()}
{'📅 *Dae oor:* ' + str(days_left) if days_left > 0 else ''}

{'Ons hoop jy geniet die platform!' if subscription.get('active') else 'Besoek asseblief ons webwerf om jou subskripsie te hernu.'}

Pryse:
• Maandeliks: R100/maand
• Eenmalig: R399 (lewenslank)

Met vriendelike groete,
Lees is Duidelik"""
    
    else:  # custom
        message = data.custom_message or "Geen boodskap gespesifiseer nie."
    
    # Save notification record
    now = datetime.now(timezone.utc).isoformat()
    notification_doc = {
        "id": str(uuid.uuid4()),
        "learner_id": data.learner_id,
        "learner_name": learner_name,
        "message_type": data.message_type,
        "message": message,
        "created_at": now,
        "sent": False
    }
    await db.notifications.insert_one(notification_doc)
    
    return {
        "message": message,
        "learner_name": learner_name,
        "parent_whatsapp": learner.get("parent_whatsapp"),
        "parent_email": learner.get("parent_email")
    }

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Get all generated notifications"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    notifications = await db.notifications.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return notifications

# Audio Upload for Listening/Spelling Tests
@api_router.post("/texts/{text_id}/audio")
async def upload_text_audio(
    text_id: str,
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """Upload admin-recorded audio for a text (listening/spelling test)"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    # Check if text exists
    text = await db.texts.find_one({"id": text_id})
    if not text:
        raise HTTPException(status_code=404, detail="Teks nie gevind nie")
    
    # Save audio file
    audio_id = str(uuid.uuid4())
    upload_dir = ROOT_DIR / "uploads" / "text_audio"
    upload_dir.mkdir(parents=True, exist_ok=True)
    
    file_ext = file.filename.split(".")[-1] if file.filename else "mp3"
    file_path = upload_dir / f"{audio_id}.{file_ext}"
    
    async with aiofiles.open(file_path, 'wb') as out_file:
        content = await file.read()
        await out_file.write(content)
    
    # Update text with audio URL
    audio_url = f"/api/audio/text/{audio_id}.{file_ext}"
    await db.texts.update_one(
        {"id": text_id},
        {"$set": {"audio_url": audio_url, "audio_file_path": str(file_path)}}
    )
    
    return {"audio_url": audio_url, "message": "Oudio suksesvol opgelaai"}

@api_router.get("/audio/text/{filename}")
async def serve_text_audio(filename: str):
    """Serve audio file for a text"""
    file_path = ROOT_DIR / "uploads" / "text_audio" / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Oudio nie gevind nie")
    
    return FileResponse(file_path, media_type="audio/mpeg")

# Parent Portal Routes
@api_router.post("/parent/generate-link")
async def generate_parent_link(data: ParentLinkCreate, current_user: dict = Depends(get_current_user)):
    """Admin generates a unique parent link for a learner"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    learner = await db.learners.find_one({"id": data.learner_id}, {"_id": 0})
    if not learner:
        raise HTTPException(status_code=404, detail="Leerder nie gevind nie")
    
    # Generate unique token
    import secrets
    parent_token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc).isoformat()
    
    parent_link_doc = {
        "id": str(uuid.uuid4()),
        "token": parent_token,
        "learner_id": data.learner_id,
        "learner_name": f"{learner.get('name', '')} {learner.get('surname', '')}",
        "verified": False,
        "verified_whatsapp": None,
        "created_at": now
    }
    
    await db.parent_links.insert_one(parent_link_doc)
    
    return {
        "token": parent_token,
        "learner_name": parent_link_doc["learner_name"],
        "message": "Ouer skakel geskep"
    }

@api_router.get("/parent/links")
async def get_parent_links(current_user: dict = Depends(get_current_user)):
    """Get all parent links (admin only)"""
    if current_user["user_type"] != "admin":
        raise HTTPException(status_code=403, detail="Slegs admin toegang")
    
    links = await db.parent_links.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return links

@api_router.post("/parent/request-otp")
async def request_parent_otp(data: ParentOTPRequest):
    """Parent requests OTP via WhatsApp number"""
    # Verify token exists
    link = await db.parent_links.find_one({"token": data.parent_token}, {"_id": 0})
    if not link:
        raise HTTPException(status_code=404, detail="Ongeldige skakel")
    
    # Generate OTP (6 digits)
    import random
    otp = ''.join([str(random.randint(0, 9)) for _ in range(6)])
    
    # Store OTP temporarily (expires in 10 minutes)
    now = datetime.now(timezone.utc)
    otp_doc = {
        "parent_token": data.parent_token,
        "whatsapp_number": data.whatsapp_number,
        "otp": otp,
        "created_at": now.isoformat(),
        "expires_at": (now + timedelta(minutes=10)).isoformat()
    }
    
    # Remove old OTPs for this token
    await db.parent_otps.delete_many({"parent_token": data.parent_token})
    await db.parent_otps.insert_one(otp_doc)
    
    # Generate WhatsApp message for admin to send
    learner_name = link.get("learner_name", "")
    message = f"""🔐 *Lees is Duidelik - Ouer Portaal*

Jou OTP kode is: *{otp}*

Hierdie kode is geldig vir 10 minute.

Gebruik hierdie kode om toegang te kry tot {learner_name} se vordering.

Met vriendelike groete,
Lees is Duidelik"""
    
    return {
        "message": "OTP gegenereer",
        "otp_message": message,
        "whatsapp_number": data.whatsapp_number,
        "learner_name": learner_name,
        "otp": otp  # Include OTP so admin can see it and send via WhatsApp
    }

@api_router.post("/parent/verify-otp")
async def verify_parent_otp(data: ParentOTPVerify):
    """Verify OTP and grant parent access"""
    # Find OTP record
    otp_record = await db.parent_otps.find_one({
        "parent_token": data.parent_token,
        "whatsapp_number": data.whatsapp_number,
        "otp": data.otp
    })
    
    if not otp_record:
        raise HTTPException(status_code=400, detail="Ongeldige OTP")
    
    # Check if expired
    expires_at = datetime.fromisoformat(otp_record["expires_at"].replace('Z', '+00:00'))
    if datetime.now(timezone.utc) > expires_at:
        raise HTTPException(status_code=400, detail="OTP het verval")
    
    # Mark parent link as verified
    await db.parent_links.update_one(
        {"token": data.parent_token},
        {"$set": {"verified": True, "verified_whatsapp": data.whatsapp_number}}
    )
    
    # Clean up OTP
    await db.parent_otps.delete_many({"parent_token": data.parent_token})
    
    # Create parent session token
    parent_session = create_access_token({
        "sub": data.parent_token,
        "user_type": "parent",
        "whatsapp": data.whatsapp_number
    })
    
    return {
        "access_token": parent_session,
        "token_type": "bearer",
        "message": "Welkom! Jy het nou toegang."
    }

@api_router.get("/parent/child-progress/{parent_token}")
async def get_child_progress(parent_token: str):
    """Get child's progress for parent portal (no auth required if token valid)"""
    link = await db.parent_links.find_one({"token": parent_token}, {"_id": 0})
    if not link:
        raise HTTPException(status_code=404, detail="Ongeldige skakel")
    
    learner_id = link["learner_id"]
    
    # Get learner info
    learner = await db.learners.find_one({"id": learner_id}, {"_id": 0, "password_hash": 0})
    if not learner:
        raise HTTPException(status_code=404, detail="Leerder nie gevind nie")
    
    # Get exercise results
    results = await db.exercise_results.find({"learner_id": learner_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    
    # Calculate stats
    total_exercises = len(results)
    avg_score = sum(r.get("score", 0) for r in results) / total_exercises if total_exercises > 0 else 0
    reading_results = [r for r in results if r.get("exercise_type") == "reading_aloud"]
    avg_wpm = sum(r.get("wpm", 0) for r in reading_results) / len(reading_results) if reading_results else 0
    
    # Get subscription status
    subscription = await check_subscription(learner_id)
    
    return {
        "learner": {
            "name": learner.get("name"),
            "surname": learner.get("surname"),
            "grade": learner.get("grade"),
            "current_reading_level": learner.get("current_reading_level"),
            "school_name": learner.get("school_name")
        },
        "stats": {
            "exercises_completed": total_exercises,
            "average_score": round(avg_score, 1),
            "reading_wpm": round(avg_wpm, 1),
            "current_level": learner.get("current_reading_level", 1)
        },
        "subscription": subscription,
        "recent_results": results[:10],
        "link_verified": link.get("verified", False)
    }

@api_router.post("/parent/checkout/{parent_token}")
async def parent_checkout(parent_token: str, payment: PaymentRequest, request: Request):
    """Parent initiates payment for their child's subscription"""
    link = await db.parent_links.find_one({"token": parent_token}, {"_id": 0})
    if not link:
        raise HTTPException(status_code=404, detail="Ongeldige skakel")
    
    if payment.package_id not in PACKAGES:
        raise HTTPException(status_code=400, detail="Ongeldige pakket")
    
    package = PACKAGES[payment.package_id]
    api_key = os.environ.get('STRIPE_API_KEY')
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    checkout = StripeCheckout(api_key=api_key)
    session_request = CheckoutSessionRequest(
        success_url=f"{payment.origin_url}/parent/{parent_token}?payment=success",
        cancel_url=f"{payment.origin_url}/parent/{parent_token}?payment=cancelled",
        line_items=[{
            "price_data": {
                "currency": "zar",
                "product_data": {"name": f"Lees is Duidelik - {package['name']}"},
                "unit_amount": package["price"]
            },
            "quantity": 1
        }],
        mode="payment",
        metadata={
            "learner_id": link["learner_id"],
            "package_id": payment.package_id,
            "payment_source": "parent_portal"
        },
        webhook_url=webhook_url
    )
    
    session = checkout.create_checkout_session(session_request)
    return {"checkout_url": session.url}

# Payment Routes
@api_router.post("/payments/checkout")
async def create_checkout(payment: PaymentRequest, request: Request, current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "learner":
        raise HTTPException(status_code=403, detail="Slegs leerders")
    
    if payment.package_id not in PACKAGES:
        raise HTTPException(status_code=400, detail="Ongeldige pakket")
    
    package = PACKAGES[payment.package_id]
    api_key = os.environ.get('STRIPE_API_KEY')
    
    host_url = str(request.base_url).rstrip('/')
    webhook_url = f"{host_url}/api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    success_url = f"{payment.origin_url}/payment/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payment.origin_url}/payment/cancel"
    
    checkout_request = CheckoutSessionRequest(
        amount=package["amount"],
        currency=package["currency"],
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": current_user["user_id"],
            "package_id": payment.package_id,
            "description": package["description"]
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction record
    now = datetime.now(timezone.utc).isoformat()
    payment_doc = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "user_id": current_user["user_id"],
        "package_id": payment.package_id,
        "amount": package["amount"],
        "currency": package["currency"],
        "payment_status": "pending",
        "created_at": now,
        "updated_at": now
    }
    
    await db.payment_transactions.insert_one(payment_doc)
    
    return {"checkout_url": session.url, "session_id": session.session_id}

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(session_id: str, current_user: dict = Depends(get_current_user)):
    api_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
    
    status = await stripe_checkout.get_checkout_status(session_id)
    
    # Update payment transaction
    now = datetime.now(timezone.utc).isoformat()
    
    # Only update if not already paid (prevent double credits)
    existing = await db.payment_transactions.find_one({"session_id": session_id})
    if existing and existing.get("payment_status") != "paid":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"payment_status": status.payment_status, "updated_at": now}}
        )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount": status.amount_total / 100,
        "currency": status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    api_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            now = datetime.now(timezone.utc).isoformat()
            await db.payment_transactions.update_one(
                {"session_id": webhook_response.session_id},
                {"$set": {"payment_status": "paid", "updated_at": now}}
            )
        
        return {"status": "success"}
    except Exception as e:
        logging.error(f"Webhook error: {e}")
        return {"status": "error"}

@api_router.get("/subscription/status")
async def get_subscription_status(current_user: dict = Depends(get_current_user)):
    if current_user["user_type"] != "learner":
        raise HTTPException(status_code=403, detail="Slegs leerders")
    
    subscription = await check_subscription(current_user["user_id"])
    return subscription

# Health Check
@api_router.get("/")
async def root():
    return {"message": "Lees is Duidelik API", "status": "running"}

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
