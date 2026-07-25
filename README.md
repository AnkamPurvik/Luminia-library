# 📚 Luminia Library

**Luminia Library** is an AI-enhanced, full-stack library management system engineered with modern web aesthetics, real-time Firestore synchronization, and automated workflow intelligence. Built for seamless operations for both members and administrators.

> [!IMPORTANT]
> 📑 **Documentation & Project Reports:**
> - 📄 **[IDP Project Report](./docs/IDP_Project_Report.pdf)** - Institutional project documentation and report.
> - 📖 **[README-FEATURES.md](./README-FEATURES.md)** - Detailed technical feature walkthrough & overdue risk scoring math guide.

## 📸 Previews

| 🏛️ Library Command Center & Dashboard | 🌌 Knowledge Universe Catalog Landing |
| :---: | :---: |
| ![Command Center](./docs/screenshots/dashboard_preview.png) | ![Catalog Landing](./docs/screenshots/landing_preview.png) |

---

## 🌟 Overview

Luminia Library bridges physical library desk operations with a modern digital portal. It includes real-time OPAC catalog search, multi-book borrowing, automated FIFO hold queue notifications, payment processing for returns, Lumina Pro membership tiers, role-based activity audit logs, and an integrated support desk chat.

---

## ✨ Features

### 👤 For Members (OPAC & Dashboard)
* **Interactive Catalog (OPAC)**: Instant global search, genre filtering, and live copy availability indicators.
* **Single & Multi-Book Holds**: Borrow available copies immediately or place a pending hold when stock is out.
* **Personal Command Center**: Track active loans, request due date renewals, view reservation queue status, and manage notifications.
* **Lumina Pro Membership**: Premium tier unlocking priority reservation queue matching, zero overdue fines, and extended loan windows.
* **Support Chat & Notifications**: Real-time notifications for book availability, loan approvals, return verifications, and integrated support messaging.

### 🏢 For Administrators (Desk Operations Console)
* **Automated Hold Queue Engine**: When a book is returned or stock added, system auto-selects next-in-line pending hold (FIFO + Pro priority), marks status `Ready for Pickup`, and dispatches notification (`⚡ Auto-marked` vs `👤 Manually marked`).
* **Desk Return Approvals**: Verify physical book returns, calculate dynamic late fees, and record payment methods (Cash, UPI, Waived).
* **AI Cataloging & Stock Control**: Auto-fetch title metadata and high-res covers using Google Books & Open Library APIs with manual CRUD stock controls.
* **Role-Scoped Activity Audit Log**: Vertical timeline tracking system actions, user events, and admin operations with down-to-the-minute accuracy.
* **User Management & Role Control**: Modify user roles (`admin` / `member`), manage membership status, and inspect member loan history.

---

## 🛠️ Technology Stack

* **Frontend**: React 18 (TSX) + Vite 6 + TypeScript
* **Styling**: Tailwind CSS 4 + Motion (Framer Motion) + Glassmorphism 3.0 Design System
* **Database & Auth**: Firebase Firestore + Firebase Authentication
* **APIs**: Google Books API + Open Library API
* **Icons & Notifications**: Lucide React + React Hot Toast

---

## 🚀 Quick Start

### Installation & Setup

```bash
# Clone repository
git clone https://github.com/AnkamPurvik/Luminia-library.git

# Navigate to project directory
cd "Luminia library"

# Install dependencies
npm install

# Run dev server
npm run dev
```

---

## 📁 Repository Structure

```
Luminia library/
├── docs/
│   ├── screenshots/              # UI preview screenshots
│   │   ├── dashboard_preview.png
│   │   └── landing_preview.png
│   └── IDP_Project_Report.pdf   # Institutional Project Report PDF
├── src/
│   ├── components/               # Layouts, Modals, Support Inbox
│   ├── lib/                      # Firebase config & error handlers
│   ├── pages/                    # Home, OPAC, Dashboards, LuminaPro
│   ├── services/                 # Reservation queue auto-processing, Risk calc
│   └── types/                    # TypeScript interfaces
├── firestore.rules               # Firestore security rules
├── README-FEATURES.md            # Technical feature report
└── README.md                     # Main repository documentation
```

---

## ⚠️ Known Limitations & Future Scope

* **Borrow Limit Config Engine**: Standardize dynamic max borrow limits per role via admin settings panel.
* **External SMS/Email Dispatch**: Expand beyond in-app notifications to external Twilio SMS / SendGrid Email APIs.
* **Automated PDF Invoicing**: Export downloadable PDF receipts for return payments and fine clearances.
* **Barcode / QR Scanner**: Integrate camera barcode scanning for instant desk return verification.

---

## 📈 Version Changelog

| Version | Date | Milestone | Key Features |
| :--- | :--- | :--- | :--- |
| **v2.1** | **Jul 25, 2026** | **Queue Automation & Security Hardening** | Auto-marking reservation holds on return/stock add (`⚡ Auto-marked` vs `👤 Manually marked`), Firestore rules hardening, detailed error diagnostics, `docs/IDP_Project_Report.pdf` integration. |
| **v2.0** | **Apr 21, 2026** | **SaaS 2.0 & Mobile Overhaul** | Bottom Navigation Bar, Mobile Bento Grid, Glassmorphic Support Chat, Modify Deadline Tool, Seen/Read Status indicators. |
| **v1.7** | **Apr 11, 2026** | **Universal Nexus Update** | Global Sidebar, Universal Navigation, Real-time Clock Sync, Centralized Search. |
| **v1.0** | **Apr 03, 2026** | **Initial Foundation** | Initial OPAC release, User Dashboard, Firebase Integration. |

---

*Developed by [Ankam Purvik](https://github.com/AnkamPurvik)*
