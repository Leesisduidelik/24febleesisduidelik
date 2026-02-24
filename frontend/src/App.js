import { useState, useEffect, useRef, useCallback } from "react";
import { BrowserRouter, Routes, Route, useNavigate, Navigate, useParams, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Toaster, toast } from "sonner";
import confetti from "canvas-confetti";
import axios from "axios";
import {
  BookOpen, Mic, Headphones, Edit3, Home, User, Award, 
  LogOut, Settings, Users, FileText, Upload, ChevronRight,
  Play, Pause, Check, X, Timer, Star, TrendingUp, Volume2,
  CreditCard, Menu, ArrowLeft, Eye, EyeOff, Building2, Copy, Phone, Mail,
  MessageSquare, Send, Bell, ChevronDown, ChevronUp, ClipboardCopy
} from "lucide-react";
import "@/index.css";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axios.get(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(res => {
        setUser(res.data);
        setLoading(false);
      })
      .catch(() => {
        localStorage.removeItem("token");
        setLoading(false);
      });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (type, credentials) => {
    const endpoint = type === "admin" ? "/auth/admin/login" : "/auth/learner/login";
    const res = await axios.post(`${API}${endpoint}`, credentials);
    localStorage.setItem("token", res.data.access_token);
    const userRes = await axios.get(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${res.data.access_token}` }
    });
    setUser(userRes.data);
    return res.data;
  };

  const register = async (data) => {
    const res = await axios.post(`${API}/auth/learner/register`, data);
    localStorage.setItem("token", res.data.access_token);
    const userRes = await axios.get(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${res.data.access_token}` }
    });
    setUser(userRes.data);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return { user, loading, login, register, logout, setUser };
};

// API Helper
const api = axios.create({ baseURL: API });
api.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Components
const PageTransition = ({ children }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -10 }}
    transition={{ duration: 0.3 }}
  >
    {children}
  </motion.div>
);

const Card = ({ children, className = "", onClick, testId }) => (
  <motion.div
    whileHover={{ y: -4, boxShadow: "0 8px 30px -12px rgba(0,0,0,0.15)" }}
    className={`card ${className}`}
    onClick={onClick}
    data-testid={testId}
  >
    {children}
  </motion.div>
);

const Button = ({ children, variant = "primary", className = "", disabled, onClick, testId, type = "button" }) => (
  <motion.button
    whileHover={{ scale: disabled ? 1 : 1.02 }}
    whileTap={{ scale: disabled ? 1 : 0.98 }}
    className={`${variant === "primary" ? "btn-primary" : "btn-secondary"} ${className} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    disabled={disabled}
    onClick={onClick}
    data-testid={testId}
    type={type}
  >
    {children}
  </motion.button>
);

const Input = ({ label, error, testId, ...props }) => (
  <div className="mb-4">
    {label && <label className="block text-sm font-semibold text-text-secondary mb-2">{label}</label>}
    <input className={`input-field ${error ? "border-accent-500" : ""}`} data-testid={testId} {...props} />
    {error && <p className="text-accent-500 text-sm mt-1">{error}</p>}
  </div>
);

// Password Input with visibility toggle
const PasswordInput = ({ label, error, testId, value, onChange, ...props }) => {
  const [showPassword, setShowPassword] = useState(false);
  
  return (
    <div className="mb-4">
      {label && <label className="block text-sm font-semibold text-text-secondary mb-2">{label}</label>}
      <div className="relative">
        <input 
          type={showPassword ? "text" : "password"}
          className={`input-field pr-12 ${error ? "border-accent-500" : ""}`} 
          data-testid={testId}
          value={value}
          onChange={onChange}
          {...props} 
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary transition-colors"
          data-testid={`${testId}-toggle`}
        >
          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      </div>
      {error && <p className="text-accent-500 text-sm mt-1">{error}</p>}
    </div>
  );
};

const ProgressBar = ({ value, max = 100, label }) => (
  <div className="mb-4">
    {label && <div className="flex justify-between mb-2">
      <span className="text-sm font-medium text-text-secondary">{label}</span>
      <span className="text-sm font-bold text-primary-500">{Math.round((value/max)*100)}%</span>
    </div>}
    <div className="progress-bar">
      <motion.div 
        className="progress-bar-fill" 
        initial={{ width: 0 }}
        animate={{ width: `${(value/max)*100}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  </div>
);

// Landing Page
const LandingPage = () => {
  const navigate = useNavigate();
  
  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary-50 to-secondary-50 opacity-50" />
          <div className="max-w-6xl mx-auto px-4 py-16 relative">
            <motion.div 
              className="text-center"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 className="font-heading text-4xl md:text-6xl font-bold text-text-primary mb-6">
                Lees is <span className="text-primary-500">Duidelik</span>
              </h1>
              <p className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto mb-8">
                Help jou kind om beter te lees met interaktiewe oefeninge in Afrikaans. 
                Van begripstoetse tot hardoplees – ons maak lees pret!
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button onClick={() => navigate("/register")} testId="register-btn">
                  Begin Nou – Gratis Proeftydperk
                </Button>
                <Button variant="secondary" onClick={() => navigate("/login")} testId="login-btn">
                  Meld Aan
                </Button>
              </div>
            </motion.div>
            
            <motion.div 
              className="mt-12 relative"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              {/* Cartoon illustration hero */}
              <div className="bg-gradient-to-br from-primary-100 via-secondary-100 to-accent-100 rounded-3xl shadow-2xl mx-auto max-w-3xl w-full p-8 md:p-12">
                <div className="flex flex-col md:flex-row items-center justify-center gap-8">
                  <div className="text-center">
                    <div className="text-8xl md:text-9xl mb-4">📚</div>
                    <p className="text-xl font-heading font-bold text-primary-600">Lees</p>
                  </div>
                  <div className="text-center">
                    <div className="text-8xl md:text-9xl mb-4">🎧</div>
                    <p className="text-xl font-heading font-bold text-secondary-600">Luister</p>
                  </div>
                  <div className="text-center">
                    <div className="text-8xl md:text-9xl mb-4">✍️</div>
                    <p className="text-xl font-heading font-bold text-accent-600">Skryf</p>
                  </div>
                  <div className="text-center">
                    <div className="text-8xl md:text-9xl mb-4">⭐</div>
                    <p className="text-xl font-heading font-bold text-purple-600">Groei</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Features */}
        <div className="max-w-6xl mx-auto px-4 py-16">
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-center mb-12">
            Hoe Werk Dit?
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: BookOpen, title: "Begripstoetse", desc: "Lees stories en beantwoord vrae om begrip te verbeter" },
              { icon: Mic, title: "Hardoplees", desc: "Neem jouself op en kry terugvoer oor jou leesspoed" },
              { icon: Headphones, title: "Luistertoetse", desc: "Luister na tekste en verbeter jou gehoor" },
              { icon: Edit3, title: "Speltoetse", desc: "Oefen spelling met ouderdomsgepaste woorde" }
            ].map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="text-center h-full">
                  <feature.icon className="w-12 h-12 text-primary-500 mx-auto mb-4" strokeWidth={2} />
                  <h3 className="font-heading text-xl font-semibold mb-2">{feature.title}</h3>
                  <p className="text-text-secondary">{feature.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Pricing */}
        <div className="bg-white py-16">
          <div className="max-w-4xl mx-auto px-4">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-center mb-4">
              Pryse
            </h2>
            <p className="text-text-secondary text-center mb-12">7 dae gratis proeftydperk ingesluit!</p>
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="border-2 border-primary-500">
                <div className="text-center">
                  <h3 className="font-heading text-2xl font-bold mb-2">Maandeliks</h3>
                  <div className="text-4xl font-bold text-primary-500 mb-4">R100<span className="text-lg text-text-muted">/maand</span></div>
                  <ul className="text-left space-y-2 mb-6">
                    <li className="flex items-center gap-2"><Check className="w-5 h-5 text-primary-500" /> Alle oefeninge</li>
                    <li className="flex items-center gap-2"><Check className="w-5 h-5 text-primary-500" /> Vordering-opsporing</li>
                    <li className="flex items-center gap-2"><Check className="w-5 h-5 text-primary-500" /> Kanselleer enige tyd</li>
                  </ul>
                  <Button onClick={() => navigate("/register")} className="w-full" testId="monthly-plan-btn">
                    Kies Maandeliks
                  </Button>
                </div>
              </Card>
              <Card className="border-2 border-secondary-500 relative overflow-hidden">
                <div className="absolute top-4 right-4 bg-secondary-500 text-text-primary text-xs font-bold px-3 py-1 rounded-full">
                  SPAAR 66%
                </div>
                <div className="text-center">
                  <h3 className="font-heading text-2xl font-bold mb-2">Eenmalig</h3>
                  <div className="text-4xl font-bold text-secondary-500 mb-4">R399<span className="text-lg text-text-muted"> totaal</span></div>
                  <ul className="text-left space-y-2 mb-6">
                    <li className="flex items-center gap-2"><Check className="w-5 h-5 text-primary-500" /> Alle oefeninge</li>
                    <li className="flex items-center gap-2"><Check className="w-5 h-5 text-primary-500" /> Vordering-opsporing</li>
                    <li className="flex items-center gap-2"><Check className="w-5 h-5 text-primary-500" /> Lewenslange toegang</li>
                  </ul>
                  <Button onClick={() => navigate("/register")} className="w-full bg-secondary-500" testId="once-off-plan-btn">
                    Kies Eenmalig
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-text-primary text-white py-8">
          <div className="max-w-6xl mx-auto px-4 text-center">
            <p className="font-heading text-xl mb-2">Lees is Duidelik</p>
            <p className="text-slate-400">Gebou met liefde vir Suid-Afrikaanse leerders</p>
          </div>
        </footer>
      </div>
    </PageTransition>
  );
};

// Auth Pages
const LoginPage = ({ onLogin }) => {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [form, setForm] = useState({ username: "", password: "", email: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const credentials = isAdmin 
        ? { email: form.email, password: form.password }
        : { username: form.username, password: form.password };
      await onLogin(isAdmin ? "admin" : "learner", credentials);
      navigate(isAdmin ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Aanmelding het misluk");
    }
    setLoading(false);
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <button onClick={() => navigate("/")} className="flex items-center gap-2 text-text-muted mb-6 hover:text-text-primary">
            <ArrowLeft className="w-4 h-4" /> Terug
          </button>
          <h1 className="font-heading text-3xl font-bold text-center mb-6">
            {isAdmin ? "Admin Aanmelding" : "Leerder Aanmelding"}
          </h1>
          
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setIsAdmin(false)}
              className={`flex-1 py-2 rounded-full font-semibold transition-colors ${!isAdmin ? "bg-primary-500 text-white" : "bg-slate-100 text-text-secondary"}`}
              data-testid="learner-tab"
            >
              Leerder
            </button>
            <button
              onClick={() => setIsAdmin(true)}
              className={`flex-1 py-2 rounded-full font-semibold transition-colors ${isAdmin ? "bg-primary-500 text-white" : "bg-slate-100 text-text-secondary"}`}
              data-testid="admin-tab"
            >
              Admin
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {isAdmin ? (
              <Input
                label="E-pos"
                type="email"
                value={form.email}
                onChange={(e) => setForm({...form, email: e.target.value})}
                required
                testId="email-input"
              />
            ) : (
              <Input
                label="Gebruikersnaam"
                value={form.username}
                onChange={(e) => setForm({...form, username: e.target.value})}
                required
                testId="username-input"
              />
            )}
            <PasswordInput
              label="Wagwoord"
              value={form.password}
              onChange={(e) => setForm({...form, password: e.target.value})}
              required
              testId="password-input"
            />
            
            {error && <p className="text-accent-500 text-sm mb-4">{error}</p>}
            
            <Button type="submit" disabled={loading} className="w-full" testId="login-submit">
              {loading ? "Besig..." : "Meld Aan"}
            </Button>
          </form>

          {!isAdmin && (
            <p className="text-center mt-4 text-text-secondary">
              Nog nie geregistreer nie?{" "}
              <button onClick={() => navigate("/register")} className="text-primary-500 font-semibold" data-testid="go-to-register">
                Registreer hier
              </button>
            </p>
          )}
        </Card>
      </div>
    </PageTransition>
  );
};

const RegisterPage = ({ onRegister }) => {
  const navigate = useNavigate();
  const [registrationType, setRegistrationType] = useState("learner"); // "learner" or "school"
  const [form, setForm] = useState({
    name: "", surname: "", grade: 1, username: "", password: "", parent_permission: false, invitation_code: ""
  });
  const [schoolForm, setSchoolForm] = useState({
    school_name: "",
    contact_person: "",
    contact_email: "",
    contact_whatsapp: "",
    contact_phone: "",
    principal_contact: "",
    school_email: "",
    learner_count: 10
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [schoolSubmitted, setSchoolSubmitted] = useState(false);

  // Check for invitation code in URL
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get("code");
    if (code) {
      setForm(prev => ({...prev, invitation_code: code}));
    }
  }, []);

  const handleLearnerSubmit = async (e) => {
    e.preventDefault();
    if (!form.parent_permission) {
      setError("Ouer toestemming is nodig");
      return;
    }
    if (!form.invitation_code) {
      setError("Uitnodigingskode is nodig");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await onRegister({ ...form, grade: parseInt(form.grade) });
      toast.success("Registrasie suksesvol!");
      // Small delay to ensure state updates
      await new Promise(resolve => setTimeout(resolve, 500));
      navigate("/reading-test", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Registrasie het misluk");
    }
    setLoading(false);
  };

  const handleSchoolSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await axios.post(`${API}/schools/register`, schoolForm);
      setSchoolSubmitted(true);
      toast.success("Skool registrasie ontvang! Ons sal jou kontak.");
    } catch (err) {
      setError(err.response?.data?.detail || "Registrasie het misluk");
    }
    setLoading(false);
  };

  if (schoolSubmitted) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <Card className="w-full max-w-md text-center">
            <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="w-10 h-10 text-white" />
            </div>
            <h1 className="font-heading text-3xl font-bold mb-4">Dankie!</h1>
            <p className="text-text-secondary mb-6">
              Ons het jou skool se registrasie ontvang. Ons sal binnekort kontak maak om 'n skoolkode te skep vir jou leerders.
            </p>
            <Button onClick={() => navigate("/")} className="w-full" testId="back-home-btn">
              Terug na Tuisblad
            </Button>
          </Card>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background flex items-center justify-center p-4 py-8">
        <Card className="w-full max-w-md">
          <button onClick={() => navigate("/")} className="flex items-center gap-2 text-text-muted mb-6 hover:text-text-primary">
            <ArrowLeft className="w-4 h-4" /> Terug
          </button>
          <h1 className="font-heading text-3xl font-bold text-center mb-2">Registreer</h1>
          <p className="text-center text-text-secondary mb-6">7 dae gratis proeftydperk!</p>
          
          {/* Registration Type Toggle */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setRegistrationType("learner")}
              className={`flex-1 py-3 rounded-full font-semibold transition-colors flex items-center justify-center gap-2 ${registrationType === "learner" ? "bg-primary-500 text-white" : "bg-slate-100 text-text-secondary"}`}
              data-testid="learner-reg-tab"
            >
              <User className="w-4 h-4" /> Leerder
            </button>
            <button
              onClick={() => setRegistrationType("school")}
              className={`flex-1 py-3 rounded-full font-semibold transition-colors flex items-center justify-center gap-2 ${registrationType === "school" ? "bg-primary-500 text-white" : "bg-slate-100 text-text-secondary"}`}
              data-testid="school-reg-tab"
            >
              <Building2 className="w-4 h-4" /> Skool
            </button>
          </div>

          {registrationType === "learner" ? (
            <form onSubmit={handleLearnerSubmit}>
              <Input
                label="Uitnodigingskode"
                value={form.invitation_code}
                onChange={(e) => setForm({...form, invitation_code: e.target.value.toUpperCase()})}
                placeholder="bv. ABC12345"
                required
                testId="invitation-code-input"
              />
              
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Naam"
                  value={form.name}
                  onChange={(e) => setForm({...form, name: e.target.value})}
                  required
                  testId="name-input"
                />
                <Input
                  label="Van"
                  value={form.surname}
                  onChange={(e) => setForm({...form, surname: e.target.value})}
                  required
                  testId="surname-input"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-semibold text-text-secondary mb-2">Graad</label>
                <select
                  className="input-field"
                  value={form.grade}
                  onChange={(e) => setForm({...form, grade: e.target.value})}
                  data-testid="grade-select"
                >
                  {[1,2,3,4,5,6,7].map(g => (
                    <option key={g} value={g}>Graad {g}</option>
                  ))}
                </select>
              </div>
              
              <Input
                label="Gebruikersnaam"
                value={form.username}
                onChange={(e) => setForm({...form, username: e.target.value})}
                required
                testId="reg-username-input"
              />
              <PasswordInput
                label="Wagwoord"
                value={form.password}
                onChange={(e) => setForm({...form, password: e.target.value})}
                required
                testId="reg-password-input"
              />
              
              <label className="flex items-start gap-3 mb-6 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.parent_permission}
                  onChange={(e) => setForm({...form, parent_permission: e.target.checked})}
                  className="mt-1 w-5 h-5 rounded border-slate-300"
                  data-testid="parent-permission-checkbox"
                />
                <span className="text-sm text-text-secondary">
                  Ek bevestig dat ek ouer/voog toestemming het om hierdie kind te registreer.
                </span>
              </label>
              
              {error && <p className="text-accent-500 text-sm mb-4">{error}</p>}
              
              <Button type="submit" disabled={loading} className="w-full" testId="register-submit">
                {loading ? "Besig..." : "Registreer"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSchoolSubmit}>
              <div className="bg-slate-50 rounded-xl p-4 mb-4">
                <p className="text-sm text-text-secondary">
                  <strong>Vir skole:</strong> Registreer jou skool en ons sal 'n spesiale skoolkode skep wat al jou leerders kan gebruik om te registreer.
                </p>
              </div>
              
              <Input
                label="Skool Naam"
                value={schoolForm.school_name}
                onChange={(e) => setSchoolForm({...schoolForm, school_name: e.target.value})}
                placeholder="bv. Laerskool Pretoria-Oos"
                required
                testId="school-name-input"
              />
              
              <Input
                label="Kontakpersoon (Naam)"
                value={schoolForm.contact_person}
                onChange={(e) => setSchoolForm({...schoolForm, contact_person: e.target.value})}
                required
                testId="contact-person-input"
              />
              
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Kontakpersoon E-pos"
                  type="email"
                  value={schoolForm.contact_email}
                  onChange={(e) => setSchoolForm({...schoolForm, contact_email: e.target.value})}
                  required
                  testId="contact-email-input"
                />
                <Input
                  label="WhatsApp Nommer"
                  value={schoolForm.contact_whatsapp}
                  onChange={(e) => setSchoolForm({...schoolForm, contact_whatsapp: e.target.value})}
                  placeholder="bv. 0821234567"
                  required
                  testId="contact-whatsapp-input"
                />
              </div>
              
              <Input
                label="Telefoonnommer"
                value={schoolForm.contact_phone}
                onChange={(e) => setSchoolForm({...schoolForm, contact_phone: e.target.value})}
                placeholder="bv. 0121234567"
                testId="contact-phone-input"
              />
              
              <Input
                label="Skool E-pos"
                type="email"
                value={schoolForm.school_email}
                onChange={(e) => setSchoolForm({...schoolForm, school_email: e.target.value})}
                placeholder="bv. admin@skool.co.za"
                testId="school-email-input"
              />
              
              <Input
                label="Skoolhoof Kontakbesonderhede"
                value={schoolForm.principal_contact}
                onChange={(e) => setSchoolForm({...schoolForm, principal_contact: e.target.value})}
                placeholder="Naam en telefoonnommer"
                testId="principal-contact-input"
              />
              
              <div className="mb-4">
                <label className="block text-sm font-semibold text-text-secondary mb-2">Geskatte Aantal Leerders</label>
                <select
                  className="input-field"
                  value={schoolForm.learner_count}
                  onChange={(e) => setSchoolForm({...schoolForm, learner_count: parseInt(e.target.value)})}
                  data-testid="learner-count-select"
                >
                  <option value={10}>10 - 50 leerders</option>
                  <option value={50}>50 - 100 leerders</option>
                  <option value={100}>100 - 200 leerders</option>
                  <option value={200}>200 - 500 leerders</option>
                  <option value={500}>500+ leerders</option>
                </select>
              </div>
              
              {error && <p className="text-accent-500 text-sm mb-4">{error}</p>}
              
              <Button type="submit" disabled={loading} className="w-full" testId="school-register-submit">
                {loading ? "Besig..." : "Dien Skool Registrasie In"}
              </Button>
            </form>
          )}

          <p className="text-center mt-4 text-text-secondary">
            Reeds geregistreer?{" "}
            <button onClick={() => navigate("/login")} className="text-primary-500 font-semibold" data-testid="go-to-login">
              Meld aan
            </button>
          </p>
        </Card>
      </div>
    </PageTransition>
  );
};

// Reading Level Test
const ReadingTestPage = ({ user }) => {
  const navigate = useNavigate();
  const [stage, setStage] = useState("intro"); // intro, reading, result
  const [startTime, setStartTime] = useState(null);
  const [result, setResult] = useState(null);
  const [wordCount, setWordCount] = useState(0);
  const [errors, setErrors] = useState(0);
  
  const testText = `Die son skyn helder oor die plaas. Boer Jan stap na die skuur. Sy hond Brak loop saam. Hulle gaan die koeie melk. Die koeie staan en wag. Brak blaf hard. Die koeie skrik. Boer Jan lag. Dit is 'n goeie dag op die plaas.`;
  const wordCountTotal = testText.split(/\s+/).length;

  const startTest = () => {
    setStage("reading");
    setStartTime(Date.now());
  };

  const finishTest = async () => {
    const endTime = Date.now();
    const timeSeconds = (endTime - startTime) / 1000;
    const wordsRead = wordCount || wordCountTotal;
    
    try {
      const res = await api.post("/reading-test/submit", {
        words_read: wordsRead,
        time_seconds: timeSeconds,
        errors: errors
      });
      setResult(res.data);
      setStage("result");
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    } catch (err) {
      toast.error("Kon nie resultaat stoor nie");
    }
  };

  if (stage === "intro") {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl text-center">
            <img 
              src="https://images.pexels.com/photos/19986547/pexels-photo-19986547.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
              alt="Leerder"
              className="w-32 h-32 rounded-full mx-auto mb-6 object-cover"
            />
            <h1 className="font-heading text-3xl font-bold mb-4">Leesvlaktoets</h1>
            <p className="text-text-secondary mb-6">
              Lees die volgende teks so vinnig en akkuraat as moontlik. 
              Ons sal jou leesvlak bepaal op grond van jou spoed.
            </p>
            <Button onClick={startTest} testId="start-test-btn">
              Begin Toets
            </Button>
          </Card>
        </div>
      </PageTransition>
    );
  }

  if (stage === "reading") {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-xl font-bold">Lees Hardop</h2>
              <div className="flex items-center gap-2 text-accent-500">
                <Timer className="w-5 h-5" />
                <span className="font-mono">Tydsberekening...</span>
              </div>
            </div>
            
            <div className="bg-slate-50 rounded-2xl p-6 mb-6">
              <p className="text-lg leading-relaxed">{testText}</p>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-text-secondary mb-2">
                Hoeveel woorde het jy gelees? (opsioneel)
              </label>
              <input
                type="number"
                className="input-field"
                placeholder={wordCountTotal}
                value={wordCount || ""}
                onChange={(e) => setWordCount(parseInt(e.target.value) || 0)}
                data-testid="word-count-input"
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-semibold text-text-secondary mb-2">
                Hoeveel foute het jy gemaak?
              </label>
              <input
                type="number"
                className="input-field"
                value={errors}
                onChange={(e) => setErrors(parseInt(e.target.value) || 0)}
                min="0"
                data-testid="errors-input"
              />
            </div>
            
            <Button onClick={finishTest} className="w-full" testId="finish-test-btn">
              Klaar Gelees
            </Button>
          </Card>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <Star className="w-10 h-10 text-white" />
          </div>
          <h1 className="font-heading text-3xl font-bold mb-4">Uitstekend!</h1>
          <p className="text-text-secondary mb-6">{result?.message}</p>
          
          <div className="bg-slate-50 rounded-2xl p-6 mb-6">
            <div className="text-4xl font-bold text-primary-500 mb-2">{result?.wpm}</div>
            <div className="text-text-secondary">woorde per minuut</div>
          </div>
          
          <Button onClick={() => navigate("/dashboard")} className="w-full" testId="go-to-dashboard">
            Gaan na Dashboard
          </Button>
        </Card>
      </div>
    </PageTransition>
  );
};

// Learner Dashboard
const LearnerDashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/progress")
      .then(res => setProgress(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const exerciseTypes = [
    { id: "comprehension", icon: BookOpen, title: "Begrip", desc: "Lees en beantwoord vrae", color: "bg-primary-500" },
    { id: "reading", icon: Mic, title: "Hardoplees", desc: "Neem jouself op", color: "bg-accent-500" },
    { id: "listening", icon: Headphones, title: "Luister", desc: "Luister en leer", color: "bg-secondary-500" },
    { id: "spelling", icon: Edit3, title: "Spelling", desc: "Oefen jou spelling", color: "bg-purple-500" },
  ];

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Laai...</div>;
  }

  const subscription = user?.subscription || {};

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-24 md:pb-8">
        {/* Header */}
        <div className="bg-white shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div>
              <h1 className="font-heading text-xl font-bold">Hallo, {user?.name}!</h1>
              <p className="text-text-muted text-sm">Graad {user?.current_reading_level || user?.grade}</p>
            </div>
            <button onClick={onLogout} className="p-2 text-text-muted hover:text-accent-500" data-testid="logout-btn">
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Subscription Banner */}
        {!subscription.active && (
          <div className="bg-accent-500 text-white px-4 py-3">
            <div className="max-w-4xl mx-auto flex items-center justify-between">
              <p>Jou proeftydperk het verval</p>
              <Button variant="secondary" onClick={() => navigate("/subscription")} className="!py-2 !px-4" testId="subscribe-banner-btn">
                Teken In
              </Button>
            </div>
          </div>
        )}
        {subscription.active && subscription.type === "trial" && (
          <div className="bg-secondary-500 text-text-primary px-4 py-3">
            <div className="max-w-4xl mx-auto">
              <p>Proeftydperk: nog {subscription.days_left} dae oor</p>
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto px-4 py-6">
          {/* Progress Summary */}
          <Card className="mb-6" testId="progress-card">
            <h2 className="font-heading text-lg font-bold mb-4">Jou Vordering</h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-primary-500">{progress?.exercises_completed || 0}</div>
                <div className="text-sm text-text-muted">Oefeninge</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-secondary-500">{progress?.average_score || 0}%</div>
                <div className="text-sm text-text-muted">Gemiddeld</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-accent-500">{progress?.reading_wpm || 0}</div>
                <div className="text-sm text-text-muted">WPM</div>
              </div>
            </div>
          </Card>

          {/* Exercise Types */}
          <h2 className="font-heading text-lg font-bold mb-4">Oefeninge</h2>
          <div className="grid grid-cols-2 gap-4">
            {exerciseTypes.map((ex) => (
              <Card
                key={ex.id}
                className="cursor-pointer"
                onClick={() => navigate(`/exercise/${ex.id}`)}
                testId={`exercise-${ex.id}`}
              >
                <div className={`w-12 h-12 ${ex.color} rounded-xl flex items-center justify-center mb-3`}>
                  <ex.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-heading font-semibold">{ex.title}</h3>
                <p className="text-sm text-text-muted">{ex.desc}</p>
              </Card>
            ))}
          </div>
        </div>

        {/* Bottom Navigation */}
        <nav className="nav-bottom md:hidden">
          <div className="flex justify-around">
            <button className="nav-bottom-item active" data-testid="nav-home">
              <Home className="w-6 h-6" />
              <span className="text-xs mt-1">Tuis</span>
            </button>
            <button className="nav-bottom-item" onClick={() => navigate("/progress")} data-testid="nav-progress">
              <TrendingUp className="w-6 h-6" />
              <span className="text-xs mt-1">Vordering</span>
            </button>
            <button className="nav-bottom-item" onClick={() => navigate("/subscription")} data-testid="nav-subscription">
              <CreditCard className="w-6 h-6" />
              <span className="text-xs mt-1">Subskripsie</span>
            </button>
          </div>
        </nav>
      </div>
    </PageTransition>
  );
};

// Exercise Page
const ExercisePage = ({ user }) => {
  const navigate = useNavigate();
  const [exercises, setExercises] = useState([]);
  const [currentExercise, setCurrentExercise] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [answers, setAnswers] = useState([]);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  
  const exerciseType = window.location.pathname.split("/").pop();
  const typeLabels = {
    comprehension: "Begrip",
    reading: "Hardoplees",
    listening: "Luister",
    spelling: "Spelling"
  };

  useEffect(() => {
    api.get(`/exercises/${exerciseType}`)
      .then(res => {
        setExercises(res.data.exercises || []);
        if (res.data.exercises?.length > 0) {
          setCurrentExercise(res.data.exercises[0]);
        }
      })
      .catch(err => {
        if (err.response?.status === 402) {
          toast.error("Subskripsie vereis");
          navigate("/subscription");
        }
      })
      .finally(() => setLoading(false));
  }, [exerciseType, navigate]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];
      
      mediaRecorderRef.current.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };
      
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorderRef.current.start();
      setRecording(true);
    } catch (err) {
      toast.error("Kon nie mikrofoon kry nie");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const submitRecording = async () => {
    if (!audioBlob || !currentExercise) return;
    
    const formData = new FormData();
    formData.append("file", audioBlob, "recording.webm");
    formData.append("text_id", currentExercise.id);
    formData.append("expected_text", currentExercise.content);
    
    try {
      const res = await api.post("/reading-aloud/analyze", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setAnalysisResult(res.data);
      confetti({ particleCount: 50, spread: 60 });
      toast.success("Goed gedoen!");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Kon nie ontleed nie");
    }
  };

  const submitAnswers = async () => {
    try {
      const res = await api.post("/exercises/submit", {
        exercise_id: currentExercise.id,
        answers: answers
      });
      toast.success(res.data.message);
      confetti({ particleCount: 50, spread: 60 });
    } catch (err) {
      toast.error("Kon nie indien nie");
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Laai...</div>;
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-white shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
            <button onClick={() => navigate("/dashboard")} className="p-2" data-testid="back-btn">
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="font-heading text-xl font-bold">{typeLabels[exerciseType]}</h1>
          </div>
        </div>

        <div className="max-w-4xl mx-auto px-4 py-6">
          {exercises.length === 0 ? (
            <Card className="text-center">
              <p className="text-text-secondary">Geen oefeninge beskikbaar nie</p>
              <p className="text-sm text-text-muted mt-2">Die admin moet eers inhoud byvoeg</p>
            </Card>
          ) : (
            <Card testId="exercise-content">
              <h2 className="font-heading text-lg font-bold mb-4">{currentExercise?.title}</h2>
              
              {/* Content Display */}
              <div className="bg-slate-50 rounded-2xl p-6 mb-6">
                <p className="text-lg leading-relaxed whitespace-pre-wrap">{currentExercise?.content}</p>
              </div>

              {/* Reading Aloud */}
              {exerciseType === "reading" && (
                <div className="space-y-4">
                  <div className="flex justify-center gap-4">
                    {!recording ? (
                      <Button onClick={startRecording} testId="start-recording-btn">
                        <Mic className="w-5 h-5 mr-2" /> Begin Opname
                      </Button>
                    ) : (
                      <Button onClick={stopRecording} className="bg-accent-500" testId="stop-recording-btn">
                        <Pause className="w-5 h-5 mr-2" /> Stop Opname
                      </Button>
                    )}
                  </div>
                  
                  {recording && (
                    <div className="flex items-center justify-center gap-2">
                      <div className="recording-indicator" />
                      <span className="text-accent-500 font-medium">Neem op...</span>
                    </div>
                  )}
                  
                  {audioBlob && !recording && (
                    <div className="text-center">
                      <audio controls src={URL.createObjectURL(audioBlob)} className="mx-auto mb-4" />
                      <Button onClick={submitRecording} testId="submit-recording-btn">
                        Dien In vir Ontleding
                      </Button>
                    </div>
                  )}
                  
                  {analysisResult && (
                    <Card className="bg-primary-50 border-primary-500">
                      <h3 className="font-heading font-bold mb-2">Jou Resultaat</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <div className="text-2xl font-bold text-primary-500">{analysisResult.wpm}</div>
                          <div className="text-sm text-text-muted">WPM</div>
                        </div>
                        <div>
                          <div className="text-2xl font-bold text-secondary-500">{analysisResult.word_count}</div>
                          <div className="text-sm text-text-muted">Woorde</div>
                        </div>
                      </div>
                      {analysisResult.errors?.length > 0 && (
                        <div className="mt-4">
                          <p className="text-sm font-semibold">Moontlike foute:</p>
                          <ul className="text-sm text-text-muted">
                            {analysisResult.errors.slice(0, 5).map((e, i) => (
                              <li key={i}>{e}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </Card>
                  )}
                </div>
              )}

              {/* Comprehension/Spelling - Questions from database */}
              {(exerciseType === "comprehension" || exerciseType === "spelling") && (
                <div className="space-y-4">
                  {currentExercise?.questions && currentExercise.questions.length > 0 ? (
                    <>
                      {currentExercise.questions.map((question, idx) => (
                        <div key={question.id || idx} className="bg-slate-50 rounded-xl p-4">
                          <p className="font-semibold mb-3">{idx + 1}. {question.question_text}</p>
                          
                          {question.question_type === "multiple_choice" && question.options ? (
                            <div className="space-y-2">
                              {question.options.map((option, optIdx) => (
                                <label key={optIdx} className="flex items-center gap-3 p-3 bg-white rounded-lg cursor-pointer hover:bg-primary-50 transition-colors">
                                  <input
                                    type="radio"
                                    name={`question-${question.id}`}
                                    value={option}
                                    checked={answers[idx]?.answer === option}
                                    onChange={() => {
                                      const newAnswers = [...answers];
                                      newAnswers[idx] = { question_id: question.id, answer: option };
                                      setAnswers(newAnswers);
                                    }}
                                    className="w-5 h-5"
                                  />
                                  <span>{option}</span>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <Input
                              placeholder="Tik jou antwoord hier..."
                              value={answers[idx]?.answer || ""}
                              onChange={(e) => {
                                const newAnswers = [...answers];
                                newAnswers[idx] = { question_id: question.id, answer: e.target.value };
                                setAnswers(newAnswers);
                              }}
                              testId={`answer-${idx}`}
                            />
                          )}
                        </div>
                      ))}
                    </>
                  ) : (
                    // Fallback for old-style exercises without structured questions
                    <>
                      <p className="text-text-secondary">Tik jou antwoorde in:</p>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <Input
                          key={num}
                          label={`Antwoord ${num}`}
                          value={answers[num - 1]?.answer || answers[num - 1] || ""}
                          onChange={(e) => {
                            const newAnswers = [...answers];
                            newAnswers[num - 1] = { question_id: `q${num}`, answer: e.target.value };
                            setAnswers(newAnswers);
                          }}
                          testId={`answer-${num}`}
                        />
                      ))}
                    </>
                  )}
                  <Button onClick={submitAnswers} className="w-full" testId="submit-answers-btn">
                    Dien In
                  </Button>
                </div>
              )}

              {/* Listening - Audio Player with Questions */}
              {exerciseType === "listening" && (
                <div className="space-y-4">
                  {/* Audio Player */}
                  {currentExercise?.audio_url ? (
                    <div className="bg-slate-50 rounded-xl p-4 mb-6">
                      <p className="text-sm text-text-muted mb-2">Luister na die opname:</p>
                      <audio 
                        controls 
                        src={`${BACKEND_URL}${currentExercise.audio_url}`} 
                        className="w-full"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 mb-6 p-4 bg-slate-50 rounded-xl">
                      <Volume2 className="w-6 h-6 text-primary-500" />
                      <span className="text-text-muted">Geen oudio opgelaai nie</span>
                    </div>
                  )}
                  
                  {/* Questions */}
                  {currentExercise?.questions && currentExercise.questions.length > 0 ? (
                    currentExercise.questions.map((question, idx) => (
                      <div key={question.id || idx} className="bg-slate-50 rounded-xl p-4">
                        <p className="font-semibold mb-3">{idx + 1}. {question.question_text}</p>
                        
                        {question.question_type === "multiple_choice" && question.options ? (
                          <div className="space-y-2">
                            {question.options.map((option, optIdx) => (
                              <label key={optIdx} className="flex items-center gap-3 p-3 bg-white rounded-lg cursor-pointer hover:bg-primary-50 transition-colors">
                                <input
                                  type="radio"
                                  name={`question-${question.id}`}
                                  value={option}
                                  checked={answers[idx]?.answer === option}
                                  onChange={() => {
                                    const newAnswers = [...answers];
                                    newAnswers[idx] = { question_id: question.id, answer: option };
                                    setAnswers(newAnswers);
                                  }}
                                  className="w-5 h-5"
                                />
                                <span>{option}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <Input
                            placeholder="Tik jou antwoord hier..."
                            value={answers[idx]?.answer || ""}
                            onChange={(e) => {
                              const newAnswers = [...answers];
                              newAnswers[idx] = { question_id: question.id, answer: e.target.value };
                              setAnswers(newAnswers);
                            }}
                            testId={`listening-answer-${idx}`}
                          />
                        )}
                      </div>
                    ))
                  ) : (
                    <>
                      {[1, 2, 3].map((num) => (
                        <Input
                          key={num}
                          label={`Antwoord ${num}`}
                          value={answers[num - 1]?.answer || ""}
                          onChange={(e) => {
                            const newAnswers = [...answers];
                            newAnswers[num - 1] = { question_id: `q${num}`, answer: e.target.value };
                            setAnswers(newAnswers);
                          }}
                          testId={`listening-answer-${num}`}
                        />
                      ))}
                    </>
                  )}
                  <Button onClick={submitAnswers} className="w-full" testId="submit-listening-btn">
                    Dien In
                  </Button>
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

// Subscription Page
const SubscriptionPage = ({ user }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    api.get("/subscription/status")
      .then(res => setSubscription(res.data))
      .catch(console.error);
  }, []);

  // Check for payment success
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get("session_id");
    
    if (sessionId) {
      const pollStatus = async (attempts = 0) => {
        if (attempts >= 5) return;
        try {
          const res = await api.get(`/payments/status/${sessionId}`);
          if (res.data.payment_status === "paid") {
            toast.success("Betaling suksesvol!");
            confetti({ particleCount: 100, spread: 70 });
            navigate("/dashboard", { replace: true });
          } else {
            setTimeout(() => pollStatus(attempts + 1), 2000);
          }
        } catch (err) {
          console.error(err);
        }
      };
      pollStatus();
    }
  }, [navigate]);

  const handleCheckout = async (packageId) => {
    setLoading(true);
    try {
      const res = await api.post("/payments/checkout", {
        package_id: packageId,
        origin_url: window.location.origin
      });
      window.location.href = res.data.checkout_url;
    } catch (err) {
      toast.error(err.response?.data?.detail || "Kon nie betaling begin nie");
      setLoading(false);
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        <div className="bg-white shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
            <button onClick={() => navigate("/dashboard")} className="p-2" data-testid="back-from-sub">
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="font-heading text-xl font-bold">Subskripsie</h1>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-8">
          {subscription?.active && (
            <Card className="mb-6 border-primary-500 bg-primary-50" testId="subscription-status">
              <div className="flex items-center gap-3">
                <Check className="w-8 h-8 text-primary-500" />
                <div>
                  <p className="font-bold">Aktiewe Subskripsie</p>
                  <p className="text-sm text-text-secondary">
                    {subscription.type === "trial" && `Proeftydperk - ${subscription.days_left} dae oor`}
                    {subscription.type === "monthly" && `Maandeliks - ${subscription.days_left} dae oor`}
                    {subscription.type === "lifetime" && "Lewenslange toegang"}
                  </p>
                </div>
              </div>
            </Card>
          )}

          <div className="grid gap-6">
            <Card className="border-2 border-slate-200 hover:border-primary-500 transition-colors" testId="monthly-option">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-heading text-xl font-bold">Maandeliks</h3>
                  <p className="text-text-secondary">Kanselleer enige tyd</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">R100</div>
                  <div className="text-sm text-text-muted">/maand</div>
                </div>
              </div>
              <Button 
                onClick={() => handleCheckout("monthly")} 
                disabled={loading} 
                className="w-full"
                testId="checkout-monthly"
              >
                {loading ? "Laai..." : "Kies Maandeliks"}
              </Button>
            </Card>

            <Card className="border-2 border-secondary-500 relative" testId="once-off-option">
              <div className="absolute -top-3 right-4 bg-secondary-500 text-text-primary text-xs font-bold px-3 py-1 rounded-full">
                BESTE WAARDE
              </div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-heading text-xl font-bold">Eenmalig</h3>
                  <p className="text-text-secondary">Lewenslange toegang</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold">R399</div>
                  <div className="text-sm text-text-muted">eenmalig</div>
                </div>
              </div>
              <Button 
                onClick={() => handleCheckout("once_off")} 
                disabled={loading} 
                className="w-full bg-secondary-500 text-text-primary"
                testId="checkout-once-off"
              >
                {loading ? "Laai..." : "Kies Eenmalig"}
              </Button>
            </Card>
          </div>
        </div>
      </div>
    </PageTransition>
  );
};

// Texts Tab Component with questions and audio support
const TextsTab = ({ texts, setTexts }) => {
  const [newText, setNewText] = useState({ 
    title: "", content: "", grade_level: 1, text_type: "comprehension", questions: [] 
  });
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState({
    question_text: "", question_type: "typed", options: ["", "", "", ""], correct_answer: "", points: 10
  });
  const [expandedText, setExpandedText] = useState(null);
  const [uploadingAudio, setUploadingAudio] = useState(null);
  const audioInputRef = useRef(null);

  const addQuestion = () => {
    if (!currentQuestion.question_text || !currentQuestion.correct_answer) {
      toast.error("Vraag en korrekte antwoord is nodig");
      return;
    }
    const questionToAdd = {
      ...currentQuestion,
      id: `q_${Date.now()}`,
      options: currentQuestion.question_type === "multiple_choice" 
        ? currentQuestion.options.filter(o => o.trim()) 
        : []
    };
    setNewText({
      ...newText,
      questions: [...newText.questions, questionToAdd]
    });
    setCurrentQuestion({
      question_text: "", question_type: "typed", options: ["", "", "", ""], correct_answer: "", points: 10
    });
    setShowQuestionForm(false);
    toast.success("Vraag bygevoeg!");
  };

  const removeQuestion = (index) => {
    setNewText({
      ...newText,
      questions: newText.questions.filter((_, i) => i !== index)
    });
  };

  const handleCreateText = async () => {
    if (!newText.title || !newText.content) {
      toast.error("Titel en inhoud is nodig");
      return;
    }
    try {
      await api.post("/texts", newText);
      toast.success("Teks geskep!");
      const res = await api.get("/texts");
      setTexts(res.data);
      setNewText({ title: "", content: "", grade_level: 1, text_type: "comprehension", questions: [] });
    } catch (err) {
      toast.error("Kon nie teks skep nie");
    }
  };

  const handleDeleteText = async (textId) => {
    try {
      await api.delete(`/texts/${textId}`);
      toast.success("Teks verwyder!");
      const res = await api.get("/texts");
      setTexts(res.data);
    } catch (err) {
      toast.error("Kon nie teks verwyder nie");
    }
  };

  const handleAudioUpload = async (textId, file) => {
    setUploadingAudio(textId);
    const formData = new FormData();
    formData.append("file", file);
    
    try {
      await api.post(`/texts/${textId}/audio`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      toast.success("Oudio opgelaai!");
      const res = await api.get("/texts");
      setTexts(res.data);
    } catch (err) {
      toast.error("Kon nie oudio oplaai nie");
    }
    setUploadingAudio(null);
  };

  return (
    <div className="space-y-6">
      <Card testId="add-text-form">
        <h3 className="font-heading font-bold mb-4">Voeg Nuwe Teks By</h3>
        <div className="grid md:grid-cols-2 gap-4">
          <Input
            label="Titel"
            value={newText.title}
            onChange={(e) => setNewText({...newText, title: e.target.value})}
            testId="text-title-input"
          />
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-text-secondary mb-2">Graad</label>
              <select
                className="input-field"
                value={newText.grade_level}
                onChange={(e) => setNewText({...newText, grade_level: parseInt(e.target.value)})}
                data-testid="text-grade-select"
              >
                {[1,2,3,4,5,6,7].map(g => <option key={g} value={g}>Graad {g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-text-secondary mb-2">Tipe</label>
              <select
                className="input-field"
                value={newText.text_type}
                onChange={(e) => setNewText({...newText, text_type: e.target.value})}
                data-testid="text-type-select"
              >
                <option value="comprehension">Begripstoets</option>
                <option value="reading">Hardoplees</option>
                <option value="spelling">Spelling</option>
                <option value="listening">Luistertoets</option>
              </select>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <label className="block text-sm font-semibold text-text-secondary mb-2">Inhoud / Teks</label>
          <textarea
            className="input-field min-h-32"
            value={newText.content}
            onChange={(e) => setNewText({...newText, content: e.target.value})}
            placeholder="Tik of plak die teks hier wat die leerders moet lees..."
            data-testid="text-content-input"
          />
        </div>

        {/* Questions Section */}
        <div className="mt-6 border-t pt-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-semibold">Vrae ({newText.questions.length})</h4>
            <button
              onClick={() => setShowQuestionForm(!showQuestionForm)}
              className="text-primary-500 text-sm font-medium hover:underline"
              data-testid="add-question-btn"
            >
              + Voeg Vraag By
            </button>
          </div>

          {/* Question Form */}
          {showQuestionForm && (
            <div className="bg-slate-50 rounded-xl p-4 mb-4">
              <Input
                label="Vraag"
                value={currentQuestion.question_text}
                onChange={(e) => setCurrentQuestion({...currentQuestion, question_text: e.target.value})}
                placeholder="bv. Wat is die hond se naam?"
                testId="question-text-input"
              />
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Tipe</label>
                  <select
                    className="input-field"
                    value={currentQuestion.question_type}
                    onChange={(e) => setCurrentQuestion({...currentQuestion, question_type: e.target.value})}
                    data-testid="question-type-select"
                  >
                    <option value="typed">Tik Antwoord</option>
                    <option value="multiple_choice">Meervoudige Keuse</option>
                  </select>
                </div>
                <Input
                  label="Punte"
                  type="number"
                  value={currentQuestion.points}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, points: parseInt(e.target.value) || 10})}
                  testId="question-points-input"
                />
              </div>

              {currentQuestion.question_type === "multiple_choice" && (
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Opsies (minstens 2)</label>
                  <div className="grid grid-cols-2 gap-2">
                    {currentQuestion.options.map((opt, i) => (
                      <input
                        key={i}
                        type="text"
                        className="input-field"
                        value={opt}
                        onChange={(e) => {
                          const newOpts = [...currentQuestion.options];
                          newOpts[i] = e.target.value;
                          setCurrentQuestion({...currentQuestion, options: newOpts});
                        }}
                        placeholder={`Opsie ${i + 1}`}
                        data-testid={`option-${i}-input`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <Input
                label="Korrekte Antwoord"
                value={currentQuestion.correct_answer}
                onChange={(e) => setCurrentQuestion({...currentQuestion, correct_answer: e.target.value})}
                placeholder="Die presiese korrekte antwoord"
                testId="correct-answer-input"
              />

              <div className="flex gap-2 mt-4">
                <Button onClick={addQuestion} testId="save-question-btn">Voeg By</Button>
                <button 
                  onClick={() => setShowQuestionForm(false)}
                  className="px-4 py-2 text-text-muted hover:text-text-primary"
                >
                  Kanselleer
                </button>
              </div>
            </div>
          )}

          {/* Added Questions List */}
          {newText.questions.length > 0 && (
            <div className="space-y-2">
              {newText.questions.map((q, i) => (
                <div key={q.id || i} className="flex items-center justify-between bg-white border rounded-lg p-3">
                  <div className="flex-1">
                    <span className="font-medium">{i + 1}. {q.question_text}</span>
                    <span className="text-xs ml-2 text-text-muted">
                      ({q.question_type === "multiple_choice" ? "Keuse" : "Tik"} | {q.points} punte)
                    </span>
                  </div>
                  <button
                    onClick={() => removeQuestion(i)}
                    className="p-1 text-accent-500 hover:bg-accent-50 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button onClick={handleCreateText} className="mt-4 w-full" testId="save-text-btn">
          Stoor Teks
        </Button>
      </Card>

      <h3 className="font-heading font-bold">Bestaande Tekste</h3>
      <div className="space-y-4">
        {texts.length === 0 ? (
          <Card><p className="text-text-muted">Geen tekste geskep nie</p></Card>
        ) : (
          texts.map(text => (
            <Card key={text.id} testId={`text-${text.id}`}>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">{text.title}</h4>
                    {text.audio_url && <Volume2 className="w-4 h-4 text-primary-500" title="Het oudio" />}
                  </div>
                  <p className="text-sm text-text-muted">
                    Graad {text.grade_level} | {text.text_type} | 
                    {text.is_ai_generated ? " AI" : " Handmatig"}
                    {text.questions?.length > 0 && ` | ${text.questions.length} vrae`}
                  </p>
                  
                  <button
                    onClick={() => setExpandedText(expandedText === text.id ? null : text.id)}
                    className="text-sm text-primary-500 mt-1 flex items-center gap-1"
                  >
                    {expandedText === text.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    {expandedText === text.id ? "Versteek" : "Wys meer"}
                  </button>
                  
                  {expandedText === text.id && (
                    <div className="mt-3 bg-slate-50 rounded-lg p-3">
                      <p className="text-sm whitespace-pre-wrap">{text.content}</p>
                      
                      {text.questions?.length > 0 && (
                        <div className="mt-3 border-t pt-3">
                          <p className="text-sm font-semibold mb-2">Vrae:</p>
                          {text.questions.map((q, i) => (
                            <div key={q.id || i} className="text-sm mb-2">
                              <span className="font-medium">{i + 1}. {q.question_text}</span>
                              <span className="text-text-muted ml-2">(Antw: {q.correct_answer})</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Audio Upload for Listening/Spelling */}
                      {(text.text_type === "listening" || text.text_type === "spelling") && (
                        <div className="mt-3 border-t pt-3">
                          <p className="text-sm font-semibold mb-2">Oudio Opname:</p>
                          {text.audio_url ? (
                            <audio controls src={`${BACKEND_URL}${text.audio_url}`} className="w-full" />
                          ) : (
                            <p className="text-sm text-text-muted">Geen oudio opgelaai nie</p>
                          )}
                          <input
                            type="file"
                            accept="audio/*"
                            ref={audioInputRef}
                            className="hidden"
                            onChange={(e) => e.target.files?.[0] && handleAudioUpload(text.id, e.target.files[0])}
                          />
                          <button
                            onClick={() => audioInputRef.current?.click()}
                            className="mt-2 flex items-center gap-2 text-sm text-primary-500 hover:underline"
                            disabled={uploadingAudio === text.id}
                            data-testid={`upload-audio-${text.id}`}
                          >
                            <Upload className="w-4 h-4" />
                            {uploadingAudio === text.id ? "Laai op..." : text.audio_url ? "Vervang Oudio" : "Laai Oudio Op"}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => handleDeleteText(text.id)}
                  className="p-2 text-accent-500 hover:bg-accent-50 rounded-lg"
                  data-testid={`delete-text-${text.id}`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

// Learners Tab Component with detailed view and messaging
const LearnersTab = ({ learners, setLearners }) => {
  const [selectedLearner, setSelectedLearner] = useState(null);
  const [learnerDetail, setLearnerDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [messageType, setMessageType] = useState("progress_report");
  const [customMessage, setCustomMessage] = useState("");
  const [generatedMessage, setGeneratedMessage] = useState(null);
  const [editingContact, setEditingContact] = useState(false);
  const [contactForm, setContactForm] = useState({});

  const loadLearnerDetail = async (learnerId) => {
    setLoading(true);
    try {
      const res = await api.get(`/learners/${learnerId}`);
      setLearnerDetail(res.data);
      setContactForm({
        parent_email: res.data.learner.parent_email || "",
        parent_whatsapp: res.data.learner.parent_whatsapp || "",
        parent_phone: res.data.learner.parent_phone || ""
      });
    } catch (err) {
      toast.error("Kon nie leerder inligting laai nie");
    }
    setLoading(false);
  };

  const handleSelectLearner = (learner) => {
    setSelectedLearner(learner);
    loadLearnerDetail(learner.learner.id);
    setGeneratedMessage(null);
  };

  const generateNotification = async () => {
    try {
      const res = await api.post("/notifications/generate", {
        learner_id: learnerDetail.learner.id,
        message_type: messageType,
        custom_message: messageType === "custom" ? customMessage : null
      });
      setGeneratedMessage(res.data);
      toast.success("Boodskap gegenereer!");
    } catch (err) {
      toast.error("Kon nie boodskap genereer nie");
    }
  };

  const copyMessage = () => {
    if (generatedMessage?.message) {
      navigator.clipboard.writeText(generatedMessage.message);
      toast.success("Boodskap gekopieer! Stuur via WhatsApp.");
    }
  };

  const saveContact = async () => {
    try {
      await api.put(`/learners/${learnerDetail.learner.id}`, contactForm);
      toast.success("Kontakbesonderhede opgedateer!");
      setEditingContact(false);
      loadLearnerDetail(learnerDetail.learner.id);
    } catch (err) {
      toast.error("Kon nie opdateer nie");
    }
  };

  const generateParentLink = async () => {
    try {
      const res = await api.post("/parent/generate-link", {
        learner_id: learnerDetail.learner.id
      });
      const parentUrl = `${window.location.origin}/parent/${res.data.token}`;
      navigator.clipboard.writeText(parentUrl);
      toast.success("Ouer portaal skakel gekopieer!");
    } catch (err) {
      toast.error("Kon nie skakel skep nie");
    }
  };

  if (selectedLearner && learnerDetail) {
    return (
      <div className="space-y-6">
        <button 
          onClick={() => { setSelectedLearner(null); setLearnerDetail(null); }}
          className="flex items-center gap-2 text-text-muted hover:text-text-primary"
        >
          <ArrowLeft className="w-4 h-4" /> Terug na lys
        </button>

        {loading ? (
          <Card><p className="text-center">Laai...</p></Card>
        ) : (
          <>
            {/* Learner Info Card */}
            <Card testId="learner-detail-card">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="font-heading text-2xl font-bold">
                    {learnerDetail.learner.name} {learnerDetail.learner.surname}
                  </h2>
                  <p className="text-text-secondary">
                    Graad {learnerDetail.learner.grade} | 
                    Leesvlak: Graad {learnerDetail.learner.current_reading_level}
                    {learnerDetail.learner.school_name && ` | ${learnerDetail.learner.school_name}`}
                  </p>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                  learnerDetail.subscription?.active 
                    ? "bg-primary-100 text-primary-700" 
                    : "bg-accent-100 text-accent-700"
                }`}>
                  {learnerDetail.subscription?.active ? "Aktief" : "Onaktief"}
                </div>
              </div>

              {/* Contact Details */}
              <div className="border-t pt-4 mt-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Kontakbesonderhede</h3>
                  <button 
                    onClick={() => setEditingContact(!editingContact)}
                    className="text-primary-500 text-sm"
                  >
                    {editingContact ? "Kanselleer" : "Wysig"}
                  </button>
                </div>

                {editingContact ? (
                  <div className="space-y-3">
                    <Input
                      label="Ouer E-pos"
                      type="email"
                      value={contactForm.parent_email}
                      onChange={(e) => setContactForm({...contactForm, parent_email: e.target.value})}
                      testId="edit-parent-email"
                    />
                    <Input
                      label="WhatsApp Nommer"
                      value={contactForm.parent_whatsapp}
                      onChange={(e) => setContactForm({...contactForm, parent_whatsapp: e.target.value})}
                      placeholder="bv. 0821234567"
                      testId="edit-parent-whatsapp"
                    />
                    <Input
                      label="Telefoonnommer"
                      value={contactForm.parent_phone}
                      onChange={(e) => setContactForm({...contactForm, parent_phone: e.target.value})}
                      testId="edit-parent-phone"
                    />
                    <Button onClick={saveContact} testId="save-contact-btn">
                      Stoor
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-text-muted" />
                      <span>{learnerDetail.learner.parent_email || "Nie verskaf nie"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-text-muted" />
                      <span>{learnerDetail.learner.parent_whatsapp || "Nie verskaf nie"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-text-muted" />
                      <span>{learnerDetail.learner.parent_phone || "Nie verskaf nie"}</span>
                    </div>
                  </div>
                )}
                
                {/* Parent Portal Link Button */}
                <div className="mt-4 pt-4 border-t">
                  <button
                    onClick={generateParentLink}
                    className="w-full flex items-center justify-center gap-2 p-3 bg-secondary-100 text-secondary-700 rounded-xl hover:bg-secondary-200 transition-colors font-medium"
                    data-testid="generate-parent-link-btn"
                  >
                    <Users className="w-5 h-5" />
                    Skep Ouer Portaal Skakel
                  </button>
                  <p className="text-xs text-text-muted mt-2 text-center">
                    Stuur hierdie skakel aan die ouer sodat hulle hul kind se vordering kan sien en betaal.
                  </p>
                </div>
              </div>
            </Card>

            {/* Stats Card */}
            <div className="grid grid-cols-3 gap-4">
              <Card className="text-center">
                <div className="text-3xl font-bold text-primary-500">{learnerDetail.stats.exercises_completed}</div>
                <div className="text-sm text-text-muted">Oefeninge</div>
              </Card>
              <Card className="text-center">
                <div className="text-3xl font-bold text-primary-500">{learnerDetail.stats.average_score}%</div>
                <div className="text-sm text-text-muted">Gemiddeld</div>
              </Card>
              <Card className="text-center">
                <div className="text-3xl font-bold text-primary-500">{learnerDetail.stats.reading_wpm}</div>
                <div className="text-sm text-text-muted">WPM</div>
              </Card>
            </div>

            {/* Message Generator */}
            <Card testId="message-generator">
              <h3 className="font-heading font-bold mb-4 flex items-center gap-2">
                <Bell className="w-5 h-5" /> Stuur Kennisgewing
              </h3>
              <p className="text-sm text-text-secondary mb-4">
                Genereer 'n boodskap om via WhatsApp te stuur (kopieer en stuur self).
              </p>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-text-secondary mb-2">Boodskap Tipe</label>
                <select
                  className="input-field"
                  value={messageType}
                  onChange={(e) => setMessageType(e.target.value)}
                  data-testid="message-type-select"
                >
                  <option value="progress_report">Vorderingsverslag</option>
                  <option value="billing">Subskripsie Herinnering</option>
                  <option value="custom">Persoonlike Boodskap</option>
                </select>
              </div>

              {messageType === "custom" && (
                <div className="mb-4">
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Jou Boodskap</label>
                  <textarea
                    className="input-field min-h-[100px]"
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    placeholder="Tik jou boodskap hier..."
                    data-testid="custom-message-input"
                  />
                </div>
              )}

              <Button onClick={generateNotification} className="w-full" testId="generate-message-btn">
                Genereer Boodskap
              </Button>

              {generatedMessage && (
                <div className="mt-4 p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold">Gegenereerde Boodskap:</span>
                    <button
                      onClick={copyMessage}
                      className="flex items-center gap-1 text-primary-500 hover:bg-primary-50 px-2 py-1 rounded"
                      data-testid="copy-message-btn"
                    >
                      <ClipboardCopy className="w-4 h-4" /> Kopieer
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap text-sm bg-white p-3 rounded border">
                    {generatedMessage.message}
                  </pre>
                  {generatedMessage.parent_whatsapp && (
                    <p className="text-sm text-text-muted mt-2">
                      WhatsApp: {generatedMessage.parent_whatsapp}
                    </p>
                  )}
                </div>
              )}
            </Card>

            {/* Recent Results */}
            <Card>
              <h3 className="font-heading font-bold mb-4">Onlangse Resultate</h3>
              {learnerDetail.recent_results?.length === 0 ? (
                <p className="text-text-muted">Geen resultate nog nie</p>
              ) : (
                <div className="space-y-2">
                  {learnerDetail.recent_results?.slice(0, 10).map((result, idx) => (
                    <div key={result.id || idx} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <span className="font-medium">{result.exercise_type}</span>
                        <span className="text-sm text-text-muted ml-2">
                          {new Date(result.created_at).toLocaleDateString("af-ZA")}
                        </span>
                      </div>
                      <div className={`px-2 py-1 rounded text-sm font-medium ${
                        result.score >= 70 ? "bg-primary-100 text-primary-700" : "bg-accent-100 text-accent-700"
                      }`}>
                        {result.score}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    );
  }

  // Learner List View
  return (
    <div className="space-y-4">
      <h2 className="font-heading text-lg font-bold">Alle Leerders</h2>
      <p className="text-text-secondary text-sm">Klik op 'n leerder om hul volledige profiel, vordering en boodskappe te sien.</p>
      {learners.length === 0 ? (
        <Card><p className="text-text-muted">Geen leerders geregistreer nie</p></Card>
      ) : (
        learners.map(l => (
          <Card 
            key={l.learner.id} 
            testId={`learner-${l.learner.id}`}
            onClick={() => handleSelectLearner(l)}
            className="cursor-pointer hover:border-primary-500"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">{l.learner.name} {l.learner.surname}</h3>
                <p className="text-sm text-text-muted">
                  Graad {l.learner.current_reading_level || l.learner.grade} | 
                  {l.exercises_completed} oefeninge | 
                  {l.average_score}% gemiddeld
                  {l.learner.school_name && ` | ${l.learner.school_name}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                  l.subscription?.active 
                    ? "bg-primary-100 text-primary-700" 
                    : "bg-slate-100 text-text-muted"
                }`}>
                  {l.subscription?.type === "trial" && "Proef"}
                  {l.subscription?.type === "monthly" && "Maandeliks"}
                  {l.subscription?.type === "lifetime" && "Lewenslank"}
                  {!l.subscription?.active && "Onaktief"}
                </div>
                <ChevronRight className="w-5 h-5 text-text-muted" />
              </div>
            </div>
          </Card>
        ))
      )}
    </div>
  );
};

// Admin Dashboard
const AdminDashboard = ({ onLogout }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [learners, setLearners] = useState([]);
  const [texts, setTexts] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [schools, setSchools] = useState([]);
  const [schoolCodes, setSchoolCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [newText, setNewText] = useState({ title: "", content: "", grade_level: 1, text_type: "comprehension" });
  const [generateForm, setGenerateForm] = useState({ grade_level: 1, text_type: "comprehension", topic: "" });
  const [inviteNote, setInviteNote] = useState("");
  const [schoolCodeForm, setSchoolCodeForm] = useState({ school_id: "", max_uses: 100, note: "" });

  useEffect(() => {
    Promise.all([
      api.get("/progress/all"),
      api.get("/texts"),
      api.get("/invitations"),
      api.get("/schools").catch(() => ({ data: [] })),
      api.get("/school-codes").catch(() => ({ data: [] }))
    ])
    .then(([learnersRes, textsRes, invitesRes, schoolsRes, schoolCodesRes]) => {
      setLearners(learnersRes.data);
      setTexts(textsRes.data);
      setInvitations(invitesRes.data);
      setSchools(schoolsRes.data);
      setSchoolCodes(schoolCodesRes.data);
    })
    .catch(console.error)
    .finally(() => setLoading(false));
  }, []);

  const handleCreateText = async () => {
    try {
      await api.post("/texts", newText);
      toast.success("Teks geskep!");
      const res = await api.get("/texts");
      setTexts(res.data);
      setNewText({ title: "", content: "", grade_level: 1, text_type: "comprehension" });
    } catch (err) {
      toast.error("Kon nie teks skep nie");
    }
  };

  const handleGenerateText = async () => {
    setGenerating(true);
    try {
      const res = await api.post("/texts/generate", generateForm);
      toast.success("Teks gegenereer!");
      const textsRes = await api.get("/texts");
      setTexts(textsRes.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Kon nie genereer nie");
    }
    setGenerating(false);
  };

  const handleDeleteText = async (id) => {
    try {
      await api.delete(`/texts/${id}`);
      setTexts(texts.filter(t => t.id !== id));
      toast.success("Teks verwyder");
    } catch (err) {
      toast.error("Kon nie verwyder nie");
    }
  };

  const handleGenerateInvitation = async () => {
    try {
      const res = await api.post("/invitations/generate", { note: inviteNote });
      toast.success(`Kode geskep: ${res.data.code}`);
      setInviteNote("");
      const invitesRes = await api.get("/invitations");
      setInvitations(invitesRes.data);
    } catch (err) {
      toast.error("Kon nie kode skep nie");
    }
  };

  const handleDeleteInvitation = async (code) => {
    try {
      await api.delete(`/invitations/${code}`);
      setInvitations(invitations.filter(i => i.code !== code));
      toast.success("Kode verwyder");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Kon nie verwyder nie");
    }
  };

  const copyInviteLink = (code) => {
    const link = `${window.location.origin}/register?code=${code}`;
    navigator.clipboard.writeText(link);
    toast.success("Skakel gekopieer!");
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Laai...</div>;
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-white shadow-sm">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <h1 className="font-heading text-xl font-bold">Admin Dashboard</h1>
            <button onClick={onLogout} className="p-2 text-text-muted hover:text-accent-500" data-testid="admin-logout">
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white border-b">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex gap-1 overflow-x-auto">
              {[
                { id: "overview", icon: Home, label: "Oorsig" },
                { id: "schools", icon: Building2, label: "Skole" },
                { id: "invitations", icon: User, label: "Uitnodigings" },
                { id: "learners", icon: Users, label: "Leerders" },
                { id: "texts", icon: FileText, label: "Tekste" },
                { id: "generate", icon: Star, label: "Genereer" },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors whitespace-nowrap ${
                    activeTab === tab.id 
                      ? "border-primary-500 text-primary-500" 
                      : "border-transparent text-text-muted hover:text-text-primary"
                  }`}
                  data-testid={`tab-${tab.id}`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-6">
          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="grid md:grid-cols-4 gap-6">
              <Card testId="total-learners-card">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary-500 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{learners.length}</div>
                    <div className="text-text-muted">Totale Leerders</div>
                  </div>
                </div>
              </Card>
              <Card testId="total-texts-card">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-secondary-500 rounded-xl flex items-center justify-center">
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{texts.length}</div>
                    <div className="text-text-muted">Totale Tekste</div>
                  </div>
                </div>
              </Card>
              <Card testId="invitations-card">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">{invitations.filter(i => !i.used).length}</div>
                    <div className="text-text-muted">Oop Uitnodigings</div>
                  </div>
                </div>
              </Card>
              <Card testId="active-subs-card">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-accent-500 rounded-xl flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="text-2xl font-bold">
                      {learners.filter(l => l.subscription?.active).length}
                    </div>
                    <div className="text-text-muted">Aktiewe Subskripsies</div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Schools Tab */}
          {activeTab === "schools" && (
            <div className="space-y-6">
              <Card testId="schools-info">
                <h3 className="font-heading font-bold mb-4">Skole Bestuur</h3>
                <p className="text-text-secondary mb-4">
                  Hier kan jy skool registrasies sien en skoolkodes skep wat veelvuldige leerders kan gebruik om te registreer.
                </p>
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-sm"><strong>Gelyktydige Toegang:</strong> Die platform kan honderde leerders gelyktydig hanteer. Elke skool kry 'n unieke kode wat hul leerders kan deel.</p>
                </div>
              </Card>

              {/* School Code Generator */}
              {schools.length > 0 && (
                <Card testId="generate-school-code-form">
                  <h3 className="font-heading font-bold mb-4">Skep Skoolkode</h3>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="mb-4">
                      <label className="block text-sm font-semibold text-text-secondary mb-2">Kies Skool</label>
                      <select
                        className="input-field"
                        value={schoolCodeForm.school_id}
                        onChange={(e) => setSchoolCodeForm({...schoolCodeForm, school_id: e.target.value})}
                        data-testid="school-select"
                      >
                        <option value="">Kies 'n skool...</option>
                        {schools.filter(s => s.status === "pending" || !s.school_code).map(s => (
                          <option key={s.id} value={s.id}>{s.school_name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="mb-4">
                      <label className="block text-sm font-semibold text-text-secondary mb-2">Maksimum Leerders</label>
                      <select
                        className="input-field"
                        value={schoolCodeForm.max_uses}
                        onChange={(e) => setSchoolCodeForm({...schoolCodeForm, max_uses: parseInt(e.target.value)})}
                        data-testid="max-uses-select"
                      >
                        <option value={50}>50 leerders</option>
                        <option value={100}>100 leerders</option>
                        <option value={200}>200 leerders</option>
                        <option value={500}>500 leerders</option>
                        <option value={1000}>1000 leerders</option>
                      </select>
                    </div>
                  </div>
                  <Button 
                    onClick={async () => {
                      if (!schoolCodeForm.school_id) {
                        toast.error("Kies eers 'n skool");
                        return;
                      }
                      try {
                        const res = await api.post(`/schools/${schoolCodeForm.school_id}/generate-code`, schoolCodeForm);
                        toast.success(`Skoolkode geskep: ${res.data.code}`);
                        const [schoolsRes, codesRes] = await Promise.all([api.get("/schools"), api.get("/school-codes")]);
                        setSchools(schoolsRes.data);
                        setSchoolCodes(codesRes.data);
                      } catch (err) {
                        toast.error("Kon nie kode skep nie");
                      }
                    }}
                    className="mt-2" 
                    testId="generate-school-code-btn"
                  >
                    Skep Skoolkode
                  </Button>
                </Card>
              )}

              {/* Active School Codes */}
              <h3 className="font-heading font-bold">Aktiewe Skoolkodes</h3>
              <div className="space-y-4">
                {schoolCodes.length === 0 ? (
                  <Card><p className="text-text-muted">Geen skoolkodes geskep nie</p></Card>
                ) : (
                  schoolCodes.map(code => (
                    <Card key={code.code} testId={`school-code-${code.code}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-lg font-bold bg-primary-100 px-3 py-1 rounded text-primary-700">{code.code}</span>
                            <span className="text-xs bg-slate-100 px-2 py-1 rounded-full">
                              {code.uses}/{code.max_uses} gebruik
                            </span>
                          </div>
                          <p className="text-sm font-medium mt-1">{code.school_name}</p>
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/register?code=${code.code}`);
                            toast.success("Skakel gekopieer!");
                          }}
                          className="p-2 text-primary-500 hover:bg-primary-50 rounded-lg flex items-center gap-2"
                          data-testid={`copy-school-code-${code.code}`}
                        >
                          <Copy className="w-5 h-5" /> Kopieer
                        </button>
                      </div>
                    </Card>
                  ))
                )}
              </div>

              {/* Pending School Registrations */}
              <h3 className="font-heading font-bold mt-8">Skool Registrasies</h3>
              <div className="space-y-4">
                {schools.length === 0 ? (
                  <Card><p className="text-text-muted">Geen skool registrasies ontvang nie</p></Card>
                ) : (
                  schools.map(school => (
                    <Card key={school.id} testId={`school-${school.id}`}>
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-3">
                            <Building2 className="w-5 h-5 text-primary-500" />
                            <h4 className="font-semibold">{school.school_name}</h4>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              school.status === "approved" ? "bg-primary-100 text-primary-700" :
                              school.status === "rejected" ? "bg-accent-100 text-accent-700" :
                              "bg-secondary-100 text-secondary-700"
                            }`}>
                              {school.status === "approved" ? "Goedgekeur" : school.status === "rejected" ? "Afgekeur" : "Hangende"}
                            </span>
                          </div>
                          <div className="mt-2 text-sm text-text-secondary grid grid-cols-2 gap-2">
                            <p><strong>Kontak:</strong> {school.contact_person}</p>
                            <p><strong>E-pos:</strong> {school.contact_email}</p>
                            <p><strong>WhatsApp:</strong> {school.contact_whatsapp}</p>
                            <p><strong>Leerders:</strong> {school.learner_count}+</p>
                            {school.principal_contact && <p><strong>Hoof:</strong> {school.principal_contact}</p>}
                            {school.school_code && <p><strong>Kode:</strong> {school.school_code}</p>}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Invitations Tab */}
          {activeTab === "invitations" && (
            <div className="space-y-6">
              <Card testId="generate-invite-form">
                <h3 className="font-heading font-bold mb-4">Skep Nuwe Uitnodigingskode</h3>
                <p className="text-text-secondary mb-4">
                  Skep 'n kode en stuur dit na ouers/leerders om te registreer.
                </p>
                <div className="flex gap-4">
                  <Input
                    label="Nota (opsioneel)"
                    value={inviteNote}
                    onChange={(e) => setInviteNote(e.target.value)}
                    placeholder="bv. Vir Johan se kind"
                    className="flex-1"
                    testId="invite-note-input"
                  />
                </div>
                <Button onClick={handleGenerateInvitation} className="mt-4" testId="generate-invite-btn">
                  Skep Uitnodigingskode
                </Button>
              </Card>

              <h3 className="font-heading font-bold">Alle Uitnodigingskodes</h3>
              <div className="space-y-4">
                {invitations.length === 0 ? (
                  <Card><p className="text-text-muted">Geen uitnodigingskodes geskep nie</p></Card>
                ) : (
                  invitations.map(inv => (
                    <Card key={inv.code} testId={`invite-${inv.code}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-lg font-bold bg-slate-100 px-3 py-1 rounded">{inv.code}</span>
                            {inv.used ? (
                              <span className="text-xs bg-slate-200 text-text-muted px-2 py-1 rounded-full">Gebruik</span>
                            ) : (
                              <span className="text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded-full">Beskikbaar</span>
                            )}
                          </div>
                          {inv.note && <p className="text-sm text-text-muted mt-1">{inv.note}</p>}
                          {inv.used && inv.used_by && (
                            <p className="text-sm text-text-muted mt-1">Gebruik deur leerder</p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          {!inv.used && (
                            <>
                              <button
                                onClick={() => copyInviteLink(inv.code)}
                                className="p-2 text-primary-500 hover:bg-primary-50 rounded-lg"
                                title="Kopieer skakel"
                                data-testid={`copy-invite-${inv.code}`}
                              >
                                <Copy className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleDeleteInvitation(inv.code)}
                                className="p-2 text-accent-500 hover:bg-accent-50 rounded-lg"
                                data-testid={`delete-invite-${inv.code}`}
                              >
                                <X className="w-5 h-5" />
                              </button>
                            </>
                          )}}
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Learners Tab */}
          {activeTab === "learners" && (
            <LearnersTab learners={learners} setLearners={setLearners} />
          )}

          {/* Texts Tab */}
          {activeTab === "texts" && (
            <TextsTab texts={texts} setTexts={setTexts} />
          )}

          {/* Generate Tab */}
          {activeTab === "generate" && (
            <Card testId="generate-form">
              <h3 className="font-heading font-bold mb-4">Genereer Teks met AI</h3>
              <p className="text-text-secondary mb-6">
                Gebruik KI om outomaties Afrikaanse leesmateriaal te skep vir verskillende vlakke.
              </p>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Graad</label>
                  <select
                    className="input-field"
                    value={generateForm.grade_level}
                    onChange={(e) => setGenerateForm({...generateForm, grade_level: parseInt(e.target.value)})}
                    data-testid="generate-grade-select"
                  >
                    {[1,2,3,4,5,6,7].map(g => <option key={g} value={g}>Graad {g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-text-secondary mb-2">Tipe</label>
                  <select
                    className="input-field"
                    value={generateForm.text_type}
                    onChange={(e) => setGenerateForm({...generateForm, text_type: e.target.value})}
                    data-testid="generate-type-select"
                  >
                    <option value="comprehension">Begrip</option>
                    <option value="reading">Lees</option>
                    <option value="spelling">Spelling</option>
                  </select>
                </div>
                <Input
                  label="Onderwerp (opsioneel)"
                  value={generateForm.topic}
                  onChange={(e) => setGenerateForm({...generateForm, topic: e.target.value})}
                  placeholder="bv. Diere, Sport, Familie"
                  testId="generate-topic-input"
                />
              </div>
              <Button 
                onClick={handleGenerateText} 
                disabled={generating} 
                className="mt-6"
                testId="generate-text-btn"
              >
                {generating ? "Genereer..." : "Genereer Teks"}
              </Button>
            </Card>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

// Payment Success/Cancel Pages
const PaymentSuccessPage = () => {
  const navigate = useNavigate();
  
  useEffect(() => {
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
  }, []);

  return (
    <PageTransition>
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="text-center max-w-md">
          <div className="w-20 h-20 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-white" />
          </div>
          <h1 className="font-heading text-3xl font-bold mb-4">Betaling Suksesvol!</h1>
          <p className="text-text-secondary mb-6">Dankie vir jou ondersteuning. Jy kan nou al die oefeninge geniet!</p>
          <Button onClick={() => navigate("/dashboard")} className="w-full" testId="go-to-dashboard-success">
            Gaan na Dashboard
          </Button>
        </Card>
      </div>
    </PageTransition>
  );
};

const PaymentCancelPage = () => {
  const navigate = useNavigate();

  return (
    <PageTransition>
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="text-center max-w-md">
          <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mx-auto mb-6">
            <X className="w-10 h-10 text-text-muted" />
          </div>
          <h1 className="font-heading text-3xl font-bold mb-4">Betaling Gekanselleer</h1>
          <p className="text-text-secondary mb-6">Geen probleem! Jy kan enige tyd weer probeer.</p>
          <div className="flex gap-4">
            <Button variant="secondary" onClick={() => navigate("/dashboard")} className="flex-1" testId="back-to-dashboard">
              Terug
            </Button>
            <Button onClick={() => navigate("/subscription")} className="flex-1" testId="try-again">
              Probeer Weer
            </Button>
          </div>
        </Card>
      </div>
    </PageTransition>
  );
};

// Parent Portal
const ParentPortal = () => {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const [childData, setChildData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [otpStep, setOtpStep] = useState("phone"); // phone, otp, verified
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [otpMessage, setOtpMessage] = useState(null);
  const [error, setError] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  useEffect(() => {
    loadChildData();
    // Check for payment status
    const paymentStatus = searchParams.get("payment");
    if (paymentStatus === "success") {
      toast.success("Betaling suksesvol! Dankie!");
    }
  }, [token]);

  const loadChildData = async () => {
    try {
      const res = await axios.get(`${API}/parent/child-progress/${token}`);
      setChildData(res.data);
      if (res.data.link_verified) {
        setOtpStep("verified");
      }
    } catch (err) {
      setError("Ongeldige skakel. Kontak asseblief die admin.");
    }
    setLoading(false);
  };

  const requestOTP = async () => {
    if (!whatsappNumber || whatsappNumber.length < 10) {
      setError("Voer asseblief 'n geldige WhatsApp nommer in");
      return;
    }
    setError("");
    try {
      const res = await axios.post(`${API}/parent/request-otp`, {
        whatsapp_number: whatsappNumber,
        parent_token: token
      });
      setOtpMessage(res.data);
      setOtpStep("otp");
      toast.success("OTP gegenereer! Admin sal dit aan jou stuur.");
    } catch (err) {
      setError(err.response?.data?.detail || "Kon nie OTP genereer nie");
    }
  };

  const verifyOTP = async () => {
    setError("");
    try {
      const res = await axios.post(`${API}/parent/verify-otp`, {
        whatsapp_number: whatsappNumber,
        otp: otp,
        parent_token: token
      });
      toast.success("Welkom! Jy het nou toegang.");
      setOtpStep("verified");
      loadChildData();
    } catch (err) {
      setError(err.response?.data?.detail || "Ongeldige OTP");
    }
  };

  const handleCheckout = async (packageId) => {
    setCheckoutLoading(true);
    try {
      const res = await axios.post(`${API}/parent/checkout/${token}`, {
        package_id: packageId,
        origin_url: window.location.origin
      });
      window.location.href = res.data.checkout_url;
    } catch (err) {
      toast.error("Kon nie betaling begin nie");
    }
    setCheckoutLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-text-muted">Laai...</p>
        </div>
      </div>
    );
  }

  if (error && !childData) {
    return (
      <PageTransition>
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <Card className="text-center max-w-md">
            <div className="w-20 h-20 bg-accent-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <X className="w-10 h-10 text-accent-500" />
            </div>
            <h1 className="font-heading text-2xl font-bold mb-4">Oeps!</h1>
            <p className="text-text-secondary">{error}</p>
          </Card>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="bg-white shadow-sm p-4">
          <div className="max-w-lg mx-auto">
            <h1 className="font-heading text-xl font-bold text-center text-primary-500">
              Lees is Duidelik
            </h1>
            <p className="text-center text-sm text-text-muted">Ouer Portaal</p>
          </div>
        </div>

        <div className="max-w-lg mx-auto p-4 space-y-6">
          {/* OTP Verification (if not verified) */}
          {otpStep !== "verified" && (
            <Card testId="otp-verification">
              <h2 className="font-heading text-lg font-bold mb-4">Verifieer Jou Toegang</h2>
              
              {otpStep === "phone" && (
                <>
                  <p className="text-text-secondary text-sm mb-4">
                    Voer jou WhatsApp nommer in om 'n eenmalige kode te ontvang.
                  </p>
                  <Input
                    label="WhatsApp Nommer"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="bv. 0821234567"
                    testId="parent-whatsapp-input"
                  />
                  {error && <p className="text-accent-500 text-sm mb-4">{error}</p>}
                  <Button onClick={requestOTP} className="w-full" testId="request-otp-btn">
                    Stuur OTP
                  </Button>
                </>
              )}

              {otpStep === "otp" && (
                <>
                  <div className="bg-primary-50 rounded-xl p-4 mb-4">
                    <p className="text-sm text-primary-700">
                      <strong>OTP Kode:</strong> {otpMessage?.otp}
                    </p>
                    <p className="text-xs text-primary-600 mt-1">
                      Die admin sal hierdie kode aan jou WhatsApp stuur.
                    </p>
                  </div>
                  <Input
                    label="Voer OTP Kode In"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="6-syfer kode"
                    testId="otp-input"
                  />
                  {error && <p className="text-accent-500 text-sm mb-4">{error}</p>}
                  <Button onClick={verifyOTP} className="w-full" testId="verify-otp-btn">
                    Verifieer
                  </Button>
                  <button 
                    onClick={() => setOtpStep("phone")} 
                    className="w-full text-center text-sm text-text-muted mt-3"
                  >
                    Terug
                  </button>
                </>
              )}
            </Card>
          )}

          {/* Child Info Card */}
          {childData && (
            <>
              <Card testId="child-info-card">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center">
                    <User className="w-8 h-8 text-primary-500" />
                  </div>
                  <div>
                    <h2 className="font-heading text-xl font-bold">
                      {childData.learner.name} {childData.learner.surname}
                    </h2>
                    <p className="text-text-secondary">
                      Graad {childData.learner.grade} | 
                      Leesvlak: Graad {childData.learner.current_reading_level}
                    </p>
                    {childData.learner.school_name && (
                      <p className="text-sm text-text-muted">{childData.learner.school_name}</p>
                    )}
                  </div>
                </div>
              </Card>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4">
                <Card className="text-center">
                  <div className="text-3xl font-bold text-primary-500">{childData.stats.exercises_completed}</div>
                  <div className="text-xs text-text-muted">Oefeninge</div>
                </Card>
                <Card className="text-center">
                  <div className="text-3xl font-bold text-primary-500">{childData.stats.average_score}%</div>
                  <div className="text-xs text-text-muted">Gemiddeld</div>
                </Card>
                <Card className="text-center">
                  <div className="text-3xl font-bold text-primary-500">{childData.stats.reading_wpm}</div>
                  <div className="text-xs text-text-muted">WPM</div>
                </Card>
              </div>

              {/* Subscription Status */}
              <Card testId="subscription-card">
                <h3 className="font-heading font-bold mb-3">Subskripsie Status</h3>
                <div className={`p-4 rounded-xl ${childData.subscription?.active ? "bg-primary-50" : "bg-accent-50"}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-semibold ${childData.subscription?.active ? "text-primary-700" : "text-accent-700"}`}>
                        {childData.subscription?.active ? "Aktief" : "Onaktief"}
                      </p>
                      <p className="text-sm text-text-muted">
                        {childData.subscription?.type === "trial" && `Proeftydperk - ${childData.subscription?.days_left} dae oor`}
                        {childData.subscription?.type === "monthly" && "Maandelikse subskripsie"}
                        {childData.subscription?.type === "lifetime" && "Lewenslange toegang"}
                        {!childData.subscription?.active && "Subskripsie benodig"}
                      </p>
                    </div>
                    {childData.subscription?.active ? (
                      <Check className="w-8 h-8 text-primary-500" />
                    ) : (
                      <X className="w-8 h-8 text-accent-500" />
                    )}
                  </div>
                </div>

                {/* Payment Options */}
                {(!childData.subscription?.active || childData.subscription?.type === "trial") && (
                  <div className="mt-4 space-y-3">
                    <p className="text-sm text-text-secondary">Kies 'n plan om voort te gaan:</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => handleCheckout("monthly")}
                        disabled={checkoutLoading}
                        className="p-4 border-2 border-slate-200 rounded-xl hover:border-primary-500 transition-colors"
                        data-testid="parent-checkout-monthly"
                      >
                        <div className="font-bold">R100/maand</div>
                        <div className="text-xs text-text-muted">Maandeliks</div>
                      </button>
                      <button
                        onClick={() => handleCheckout("lifetime")}
                        disabled={checkoutLoading}
                        className="p-4 border-2 border-primary-500 rounded-xl bg-primary-50"
                        data-testid="parent-checkout-lifetime"
                      >
                        <div className="font-bold text-primary-700">R399 eenmalig</div>
                        <div className="text-xs text-primary-600">Lewenslank</div>
                      </button>
                    </div>
                  </div>
                )}
              </Card>

              {/* Recent Results */}
              <Card testId="recent-results">
                <h3 className="font-heading font-bold mb-3">Onlangse Resultate</h3>
                {childData.recent_results?.length === 0 ? (
                  <p className="text-text-muted text-sm">Geen resultate nog nie</p>
                ) : (
                  <div className="space-y-2">
                    {childData.recent_results?.map((result, idx) => (
                      <div key={result.id || idx} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div>
                          <span className="font-medium text-sm capitalize">{result.exercise_type?.replace("_", " ")}</span>
                          <span className="text-xs text-text-muted ml-2">
                            {new Date(result.created_at).toLocaleDateString("af-ZA")}
                          </span>
                        </div>
                        <div className={`px-2 py-1 rounded text-sm font-medium ${
                          result.score >= 70 ? "bg-primary-100 text-primary-700" : "bg-accent-100 text-accent-700"
                        }`}>
                          {result.score}%
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

// Protected Route
const ProtectedRoute = ({ children, user, loading, requiredType }) => {
  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Laai...</div>;
  }
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredType && user.user_type !== requiredType) {
    return <Navigate to={user.user_type === "admin" ? "/admin" : "/dashboard"} replace />;
  }
  
  return children;
};

// Main App
function App() {
  const { user, loading, login, register, logout } = useAuth();

  return (
    <BrowserRouter>
      <Toaster position="top-center" richColors />
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/" element={user ? <Navigate to={user.user_type === "admin" ? "/admin" : "/dashboard"} /> : <LandingPage />} />
          <Route path="/login" element={user ? <Navigate to={user.user_type === "admin" ? "/admin" : "/dashboard"} /> : <LoginPage onLogin={login} />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <RegisterPage onRegister={register} />} />
          
          <Route path="/reading-test" element={
            <ProtectedRoute user={user} loading={loading} requiredType="learner">
              <ReadingTestPage user={user} />
            </ProtectedRoute>
          } />
          
          <Route path="/dashboard" element={
            <ProtectedRoute user={user} loading={loading} requiredType="learner">
              <LearnerDashboard user={user} onLogout={logout} />
            </ProtectedRoute>
          } />
          
          <Route path="/exercise/:type" element={
            <ProtectedRoute user={user} loading={loading} requiredType="learner">
              <ExercisePage user={user} />
            </ProtectedRoute>
          } />
          
          <Route path="/subscription" element={
            <ProtectedRoute user={user} loading={loading} requiredType="learner">
              <SubscriptionPage user={user} />
            </ProtectedRoute>
          } />
          
          <Route path="/admin" element={
            <ProtectedRoute user={user} loading={loading} requiredType="admin">
              <AdminDashboard onLogout={logout} />
            </ProtectedRoute>
          } />
          
          <Route path="/payment/success" element={<PaymentSuccessPage />} />
          <Route path="/payment/cancel" element={<PaymentCancelPage />} />
          
          <Route path="/parent/:token" element={<ParentPortal />} />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </BrowserRouter>
  );
}

export default App;
