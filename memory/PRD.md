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

## Core Requirements (Static)

### Authentication
- [x] Admin login (email/password)
- [x] Learner registration (name, surname, grade, username, password, parent permission)
- [x] Learner login
- [x] JWT-based authentication
- [x] Invitation code system for controlled registration
- [x] **NEW: Show/hide password toggle on login and registration**
- [x] **NEW: School registration with school codes**

### Reading Level Test
- [x] Initial assessment on registration
- [x] WPM calculation
- [x] Automatic grade level assignment (20 WPM per grade)

### Exercises
- [x] Comprehension (read text, answer questions)
- [x] Reading Aloud (record audio, AI analysis)
- [x] Listening (admin-uploaded audio)
- [x] Spelling (word lists)

### Content Management (Admin)
- [x] Manual text upload
- [x] AI text generation (GPT-5.2 via Emergent)
- [x] Audio upload for listening tests
- [x] Delete texts
- [x] Invitation code management
- [x] **NEW: School registration management**
- [x] **NEW: School code generation (SCH-XXXXXX format)**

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
- Invitation code system for controlled learner registration
- Reading test submission and level calculation
- Text CRUD operations
- AI text generation endpoint
- Audio upload for admin
- Speech-to-text analysis using OpenAI Whisper
- Exercise submission and scoring
- Progress tracking APIs
- Stripe checkout integration
- Subscription status checking
- Responsive landing page in Afrikaans
- Diverse South African imagery
- Registration flow with parent permission
- Login (admin/learner tabs)
- Reading level test interface
- Learner dashboard with progress
- All 4 exercise types
- Audio recording for reading aloud
- Admin dashboard with tabs
- Subscription/payment page
- Mobile-first design with bottom navigation

### February 24, 2026
- **Show/Hide Password Toggle**: Eye icon on password fields to reveal/hide password
- **School Registration System**: 
  - New "Skool" tab on registration page
  - School registration form with: school name, contact person, email, WhatsApp, phone, principal contact, estimated learners
  - Schools management tab in admin dashboard
  - School code generation (SCH-XXXXXX format) for bulk learner registration
  - School codes can be used by multiple learners (configurable limit: 50-1000)
- **Improved Navigation**: Better routing after registration

## Scalability / Concurrent Access
- The platform is built on FastAPI + MongoDB which can handle **hundreds to thousands of concurrent users**
- Each school gets a unique code that their learners can share
- No practical limit on simultaneous learner sessions

## How to Use

### For Individual Learners
1. Get an invitation code from admin
2. Go to register page → Leerder tab
3. Enter code and fill in details
4. Complete reading test
5. Start exercises

### For Schools
1. Go to register page → Skool tab
2. Fill in school details (name, contacts, estimated learners)
3. Admin will approve and generate a school code (SCH-XXXXXX)
4. Share this code with all learners at your school
5. Each learner registers with same code

### For Admin
1. Login at /login → Admin tab
2. View Schools tab to see pending registrations
3. Generate school codes for approved schools
4. Monitor learners and progress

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

## Prioritized Backlog

### P0 (Critical) - DONE
- [x] Core auth flows
- [x] Reading level test
- [x] Basic exercises
- [x] Payment integration
- [x] School registration system
- [x] Password visibility toggle

### P1 (High Priority)
- [ ] Admin audio upload UI improvements
- [ ] Listening test audio playback integration
- [ ] Better answer validation for exercises
- [ ] Comprehension question parsing from AI responses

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
1. Test school registration flow with real schools
2. Upload more Afrikaans content
3. Record native audio for listening tests
4. Monitor subscription conversions
5. Gather feedback for improvements
