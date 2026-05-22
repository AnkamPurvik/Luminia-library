# 📚 Luminia Library

**Luminia Library** is a state-of-the-art, AI-enhanced library management system built with high-fidelity aesthetics and modern web performance. Designed to provide a seamless experience for both members and administrators.

> [!IMPORTANT]
> 📖 **Project Presentation & Technical Feature Guide:** We have created a comprehensive, teacher-facing feature walkthrough and student report in [README-FEATURES.md](file:///d:/Codes/Luminia%20library/README-FEATURES.md). It covers the full system architecture, user dashboard, advanced administrators monitor, and the math behind our predictive overdue risk scoring algorithm!

![Lumina Preview](https://via.placeholder.com/1200x600/6366f1/ffffff?text=Luminia+Library+Management+System)

---

## ✨ Features

### 🏢 For Administrators
*   **Time-Action Audit Log**: A precision vertical timeline tracking every book movement (borrow/return/overdue) with down-to-the-minute accuracy.
*   **AI Cataloging**: Instantly populate book metadata and high-resolution covers using Google Books & Open Library ISBN fetching.
*   **Late Fee Auto-Calculator**: Dynamic calculation of fines based on real-time overdue metrics.
*   **One-Click User Management**: Effortlessly swap roles, manage Lumina Pro upgrades, and view detailed user histories.
*   **Inventory Control**: Full CRUD operations for books with sophisticated visual stock indicators.

### 👤 For Members (OPAC)
*   **Advanced Search**: Instantly find titles through a global search powered by intelligent genre matching.
*   **Lumina Pro**: A premium subscription model offering unlimited borrowing, zero fines, and extended loan periods.
*   **One-Click Borrowing**: Borrow any available copy instantly or reserve it if stock is out.
*   **Smart Dashboard**: A personal command center showing active loans, due dates, and reservation status.

---

## 🛠️ Technology Stack

*   **Frontend**: React (TSX) + Vite 6
*   **Styling**: Tailwind CSS 4 + Motion (Motion for React)
*   **Database & Auth**: Firebase Firestore + Firebase Authentication
*   **Intelligence**: Integration with Google Books & Open Library APIs
*   **Deployment**: GitHub Pages (Static Hosting)

---

## 🚀 Quick Start

### Installation
```bash
# Clone the repository
git clone https://github.com/AnkamPurvik/Luminia-library.git

# Install dependencies
npm install

# Run the project locally
npm run dev
```

---

---

## 📈 Changelog & Features Added Timeline

| Version | Date | Milestone | Key Features Added |
| :--- | :--- | :--- | :--- |
| **v2.0** | **Apr 21, 2026** | **SaaS 2.0 & Mobile Overhaul** | **Bottom Navigation Bar**, **Mobile Bento Grid Stacking**, **Glassmorphic Support Chat**, Admin **Modify Deadline Tool**, User **Update Notifications**, **Seen/Read Status indicators**, **Haptic Feedback Integration**, **Quick Replies**, and Firestore Security Rules for Chat. |
| **v1.7** | **Apr 11, 2026** | **Universal Nexus Update** | **Global Sidebar Architecture**, Universal Navigation, High-Fidelity Header, **Real-time Digital Clock Sync**, Centralized Search, Dark Mode Form Refinement. |
| **v1.6** | Apr 11, 2026 | Indigo/Cyan Modernization | Full Functional Activity Timeline, Professional Indigo/Cyan Design System, Glassmorphism 3.0, Premium Admin Console, Real-time Sync Indicators. |
| **v1.5** | Apr 11, 2026 | 360° Forge Overhaul | Universal Dark Mode 2.0, Glassmorphism Panels, Initial Design Refinement. |
| **v1.4** | Apr 11, 2026 | System Intelligence | Admin Activity Timeline Prototype, Real-time System Logs, Activity Search/Filter. |
| **v1.3** | Apr 04, 2026 | Deployment & Stability | GitHub Pages fix, Firestore Security Hardening, Error Handling Toast. |
| **v1.2** | Apr 04, 2026 | Admin Precision | Time-Action Audit Log, ISBN High-Res Covers, Firebase Auth Refinement. |
| **v1.1** | Apr 03, 2026 | UI Modernization | Centralized Search, Dynamic Navbar, Lumina Pro Integration. |
| **v1.0** | Apr 03, 2026 | The Foundation | Initial OPAC release, User Dashboard, Firebase Backend. |

---

## 🛡️ Administrative Console
Accessing the admin console requires an account with `'admin'` role assigned in the Firestore `users` collection.
*   **Dashboard URL**: `/admin`
*   **Activity Timeline**: `/admin/timeline`
*   **Movement History**: `/admin/book/:id`

---

## 📸 Project Context
This project was developed with a focus on **Premium UI/UX**, utilizing glassmorphism, vibrant color palettes, and interactive micro-animations to provide a professional, enterprise-grade feel.

---

*Developed with ❤️ by [Ankam Purvik](https://github.com/AnkamPurvik)*
