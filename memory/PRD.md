# Lees is Duidelik - PRD (Product Requirements Document)

## Project Overview
**App Name:** Lees is Duidelik  
**Language:** Afrikaans  
**Platform:** Progressive Web App (PWA)  
**Target Audience:** South African primary school learners (Grade 1-7), parents/guardians, schools  
**Created:** January 2026
**Last Updated:** February 24, 2026

## Original Problem Statement
Build an Afrikaans reading education web app to help learners improve reading skills through:
1. Learner registration with parental permission
2. Initial reading level assessment (20 WPM per grade level)
3. Four exercise types: Comprehension, Reading Aloud, Listening, Spelling
4. AI-generated and manually uploaded Afrikaans texts
5. Audio recording analysis for reading aloud exercises
6. Progress tracking for learners and admin
7. 7-day free trial with subscription (R100/month or R399 once-off)

## User Personas

### Learner (Primary User)
- Age: 6-13 years (Grade 1-7)
- Needs: Simple, child-friendly interface
- Goal: Improve Afrikaans reading skills through practice

### Parent/Guardian
- Provides permission for registration
- Monitors child's progress
- Receives WhatsApp notifications about progress

### School Administrator
- Registers school for bulk learner access
- Receives school code for learners to use
- Can track multiple learners from same school

### Admin/Teacher (App Owner)
- Single admin managing content and learners
- Uploads listening audio in native Afrikaans
- Monitors all learner progress
- Generates AI content when needed
- Creates invitation codes and school codes for new learners
- Sends progress reports and billing reminders

## Core Requirements (Static)

### Authentication
- [x] Admin login (email/password)
- [x] Learner registration (name, surname, grade, username, password, parent permission)
- [x] Learner login
- [x] JWT-based authentication
- [x] Invitation code system for controlled registration
- [x] Show/hide password toggle on login and registration
- [x] School registration with school codes

### Reading Level Test
- [x] Initial assessment on registration
- [x] WPM calculation
- [x] Automatic grade level assignment (20 WPM per grade)

### Exercises
- [x] **Comprehension (Begripstoets)** - read text, answer questions
  - Multiple choice OR typed answer support
  - Auto-grading against correct answers
- [x] **Reading Aloud (Hardoplees)** - record audio, AI analysis
  - WPM calculation
  - Level determination
- [x] **Listening (Luistertoets)** - admin-uploaded audio
  - Questions with multiple choice OR typed answers
  - Audio playback for learners
- [x] **Spelling** - word lists with audio

### Content Management (Admin)
- [x] Manual text upload with questions
- [x] **Question Builder**: Add questions with:
  - Question text
  - Type: Multiple Choice or Typed Answer
  - Multiple choice options
  - Correct answer
  - Points per question
- [x] **Audio Upload**: For listening/spelling tests
  - Admin records and uploads their own reading
  - Audio attached to specific texts
- [x] AI text generation (GPT-5.2 via Emergent)
- [x] Delete texts
- [x] Invitation code management
- [x] School registration management
- [x] School code generation (SCH-XXXXXX format)

### Individual Learner Management (Admin)
- [x] **Detailed Learner View**:
  - Contact details (email, WhatsApp, phone)
  - Edit contact information
  - Stats (exercises completed, average score, WPM)
  - Recent results history
- [x] **Notification Generator**:
  - Progress Report (pre-formatted)
  - Billing Reminder (pre-formatted)
  - Custom Message
  - Copy button for WhatsApp sending
  - No Twilio required - admin copies and sends manually

### Auto-Grading System
- [x] All answers checked against correct answers
- [x] Score calculation based on correct/incorrect
- [x] Points system per question
- [x] Immediate feedback on submission

### Progress Tracking
- [x] Learner dashboard with stats
- [x] Admin view of all learners
- [x] Exercise completion tracking
- [x] Average scores
- [x] WPM tracking

### Payments (Stripe)
- [x] 7-day free trial
- [x] Monthly subscription: R100/month
- [x] Once-off payment: R399 lifetime

## What's Been Implemented

### January 2026
- Complete authentication system
- Basic invitation code system
- Reading test submission and level calculation
- Text CRUD operations
- AI text generation endpoint
- Audio upload for admin
- Speech-to-text analysis using OpenAI Whisper
- Exercise submission and scoring
- Progress tracking APIs
- Stripe checkout integration

### February 24, 2026 (Session 1)
- **Show/Hide Password Toggle**: Eye icon on password fields
- **School Registration System**: 
  - School registration form
  - Schools management tab in admin
  - School codes (SCH-XXXXXX format)

### February 24, 2026 (Session 2)
- **Enhanced Text Creation**:
  - Question builder with multiple choice/typed answers
  - Points per question
  - Preview questions in text list
- **Audio Upload for Listening/Spelling**:
  - Upload audio for specific texts
  - Audio playback on text cards
- **Individual Learner Detail View**:
  - Full profile with contact details
  - Editable contact information
  - Stats cards (exercises, average, WPM)
  - Results history
- **WhatsApp Notification Generator**:
  - Progress report template
  - Billing reminder template
  - Custom message option
  - Copy button for easy WhatsApp sending
- **Auto-Grading System**:
  - Answers checked against correct answers
  - Score calculation with points system
  - Graded feedback returned to learner
- **Enhanced Exercise Interface**:
  - Multiple choice questions display
  - Typed answer support
  - Audio player for listening tests

## Technical Stack
- **Frontend:** React 18, Tailwind CSS, Framer Motion, Sonner
- **Backend:** FastAPI, Motor (async MongoDB)
- **Database:** MongoDB
- **AI:** OpenAI GPT-5.2, Whisper
- **Payments:** Stripe
- **Hosting:** Emergent Platform

## Admin Credentials
- Email: admin@leesisduidelik.co.za
- Password: Admin123!

## API Endpoints (New)

### Learner Management
- `GET /api/learners/{id}` - Get detailed learner info
- `PUT /api/learners/{id}` - Update contact details

### Notifications
- `POST /api/notifications/generate` - Generate WhatsApp message
- `GET /api/notifications` - Get all notifications

### Audio
- `POST /api/texts/{id}/audio` - Upload audio for text
- `GET /api/audio/text/{filename}` - Serve audio file

## Scalability
- Hundreds to thousands of concurrent users supported
- MongoDB for horizontal scaling
- School codes for bulk registration

## Prioritized Backlog

### P0 (Critical) - DONE
- [x] Core auth flows
- [x] Reading level test
- [x] Basic exercises
- [x] Payment integration
- [x] School registration system
- [x] Question builder with auto-grading
- [x] Audio upload for listening tests
- [x] Individual learner management
- [x] WhatsApp notification generator

### P1 (High Priority)
- [ ] More Afrikaans content
- [ ] Reading aloud exercise improvements
- [ ] Comprehension question AI generation

### P2 (Medium Priority)
- [ ] Gamification (badges, streaks)
- [ ] Parent progress reports (email)
- [ ] Multiple admin support
- [ ] Exercise difficulty progression

### P3 (Nice to Have)
- [ ] Offline mode (PWA)
- [ ] Push notifications
- [ ] Social sharing
- [ ] Leaderboards

## Next Steps
1. Upload real Afrikaans content with questions
2. Record native Afrikaans audio for listening tests
3. Test school registration with real schools
4. Monitor subscription conversions
5. Gather feedback for improvements
