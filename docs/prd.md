# **RACSI – AI Exam Companion**

## **Product Requirement Document (PRD)**

---

## 1. Application Overview

### 1.1 Application Name

**RACSID Exam Portal**

---

### 1.2 Application Description

**SIDDHIVERSE** is a next-generation AI-powered study platform designed for Indian students preparing for college examinations and competitive tests.
It functions as a **personal mentor, motivator, and intelligent tutor**, **EXAM Conductor** combining advanced AI reasoning, multilingual explanations, and emotionally engaging experiences to help students study smarter and achieve better exam results.
\n---

### 1.3 Tagline\n
✨ **Study Smart. Think Deep. Win Exams.** ✨

---

### 1.4 Target Users\n
* College Students (CU / WBSU / MAKAUT)
* CBSE aspirants
* GATE / CAT and other Indian competitive exam aspirants

---

### 1.5 Brand Information

* Use the user-provided image **my pic.jpg** as brand-related visual material
* Branding credit:
  **Made by Siddhinath Chakraborty**

---

## 2. Core Features

### 2.1 AI Study Engine
\nUsers can upload:

* PDF study notes
* Previous Year Question Papers

The AI automatically generates:

* Chapter-wise most important questions
* Exam-oriented, marks-fetching answers
* Mock tests (difficulty-wise)
* Answer evaluation with detailed feedback
* Long-context reasoning and analysis
* Step-by-step, tutor-style explanations

---

### 2.2 Multilingual Intelligence\n
AI explanations are available in:

* English
* Bengali
* Hindi

Users can switch languages instantly at any time.

---

### 2.3 Human-Like AI Tutor

* Explains concepts like a friendly senior or teacher
* Breaks complex topics into simple and intuitive explanations
* Provides exam tips and highlights common mistakes
* Encourages and supports students during learning difficulties 💙

---
\n### 2.4 Mock Tests Feature

**Core Functionality:**

* AI generates mock tests based on uploaded study materials and previous year question papers
* Tests are available in multiple difficulty levels (Easy, Medium, Hard)
* Each mock test includes:
  * Time-bound exam simulation
  * Question variety matching real exam patterns
  * Instant AI-powered answer evaluation
  * Detailed performance analysis with scores
  * Section-wise breakdown of strengths and weaknesses
  * Personalized improvement suggestions

**User Experience:**

* Users can take unlimited mock tests\n* Progress tracking across all attempted tests
* Comparison of performance over time
* Retry option for previously attempted tests
* Bookmark difficult questions for later review
\n**Mock Test Dashboard:**

* Display all available mock tests
* Show completion status and scores
* Highlight recommended tests based on weak areas
* Track overall mock test performance trends

---

### 2.5 Daily Motivation & Confidence Booster

* Displays a daily motivational message when the app opens
* Shows exam-related quotes and progress reminders
* Displays encouraging messages such as:
  **You are improving 📈** after practice sessions\n
---

### 2.6 Smart Progress Dashboard

* Visual progress bars for learning tracking
* Subject-wise strength and weakness analysis
* Mock test performance improvement graphs
* **Exam Readiness Score** to indicate preparation level 💯

---
\n### 2.7 Focus Mode (Student Glow Feature)\n
* Distraction-free study environment
* Soft background animations
* Study timer with break reminders
* Dedicated screen message:
  **Deep Focus Activated 🧠✨**

---

### 2.8 Achievement & Reward System
\nBadges awarded for:
\n* Daily study streaks
* Mock test completion
* Consistency and discipline

Includes virtual certificates to boost student confidence and motivation.

---\n
### 2.9 AI Exam Strategy Planner

* Personalized study roadmap for each user
* Topic prioritization based on exam patterns
* Daily AI-generated suggestion:
  **What should I study today?**

---

### 2.10 Ask Doubt Like Chat (24×7 AI Support)

Students can ask questions related to:

* Conceptual doubts
* Exam patterns and marking schemes
* Last-minute revision queries

The AI responds with **clear, calm, accurate, and motivating explanations**.

---

## 3. User Experience Requirements

### 3.1 Welcome Experience
\nWhen the app or website opens:

* Celebration emojis 🎉✨
* Smooth welcome animations\n* Glowing text display:\n  **Welcome to Siddhiverse**

---

### 3.2 Design Style

* Clean, modern, and student-friendly UI
* Attractive and recognizable app icon
* Smooth transitions and responsive design
\n---

## 4. Subscription & Payment

### 4.1 Subscription Pricing

* Monthly subscription plans ranging from **₹99 to ₹199**

---

### 4.2 Payment Flow

1. User makes payment to **7586089492**
2. User uploads a payment receipt copy
3. System performs automated receipt verification using AI:\n   * Extract the following information from the receipt image:
     - Paid amount
     - Receiver UPI number or UPI ID
     - Transaction ID / UTR number
     - Date of transaction
     - Payment status (Success / Completed / Failed)
   * Verification rules:
     - Amount must be exactly ₹99 or ₹199
     - Receiver must be 7586089492 (or matching UPI ID)
     - Payment status must indicate Success or Completed
   * If ALL conditions match: Return approved
   * If ANY condition fails or data is missing: Return rejected
   * Do not guess missing values, be strict in verification
4. Verification result returned in JSON format:
```json
{
  \"status\": \"approved\" | \"rejected\",
  \"reason\": \"Valid payment receipt\" | \"<specific rejection reason>\"
}
```\n5. System automatically sends payment confirmation within **1 minute** for approved receipts
6. SMS notification sent to user confirming payment received\n7. Premium access is activated immediately after confirmation

---\n
## 5. Backend & Administration

### 5.1 Backend Features

* Secure user authentication system
* File upload and storage management
* AI processing and inference engine
* Automated payment receipt verification system
* Automated payment confirmation system
* SMS notification service integration

---
\n### 5.2 Admin Panel

**Admin Access Control:**
* Only the app creator (Siddhinath Chakraborty) has admin panel access
* Regular users cannot access the admin panel

**Admin Panel Features:**\n
* User account management\n* Payment receipt verification system
* Subscription activation and control
* View all user messages and activity\n* Full access to all app data and user information
* Monitor user engagement and usage patterns

---

### 5.3 Technical Requirements
\n* Full-stack implementation
* High performance and fast response time\n* Clean, maintainable, and scalable codebase
* Production-ready deployment
* Error-free and secure backend architecture\n* Role-based access control system to restrict admin features to creator only\n
---

## 6. Final Goal

To deliver a **premium, emotionally engaging, AI-powered exam preparation platform** that:

* Feels motivating
* Feels intelligent
* Feels personal
* Encourages students to return daily and study consistently

---

## 7. Reference Files
\n1. User-uploaded image: **my pic.jpg**