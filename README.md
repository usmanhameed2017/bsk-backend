## 🎬 BSK-TV — Your Ultimate Entertainment Video Streaming Platform

BSK-TV is a robust and secure backend service built with Node.js and Express.js, designed to power a modern video streaming platform.
It provides a high-performance API layer that supports multi-user account management, video streaming, secure authentication, and payment integrations — all optimized for scalability.

### 🚀 Key Features

#### 🎥 Video Streaming Engine
Stream movies and TV shows seamlessly with adaptive performance and efficient file delivery.
ImageKit integration ensures optimized thumbnails, video previews, and on-the-fly image transformations.

#### 👥 Multi-User Account System
Users can share a single account with multiple profiles — each maintaining independent watch history, favorites, and preferences.

#### 🔐 Advanced Authentication & Security
Powered by JWT (JSON Web Token) for stateless sessions and bcrypt for encrypted password storage.
Helmet and Express Rate Limit add extra layers of API security, preventing brute-force and DDoS attacks.

#### 💳 Stripe & PayPal Integration
Dual payment gateway support for flexible subscriptions and transactions.
Every payment is securely stored, tracked, and verified through a dedicated payments module.

#### 🧩 Data Modeling & Aggregation Pipelines
Built using Mongoose, each entity (User, Video, Subscription, Payment, Watch History) is modeled for clarity and scalability.
Aggregation pipelines are used for insights — like most-watched genres, top creators, and revenue analytics.

#### 🌐 Cross-Origin Ready (CORS)
Configured with fine-grained rules to allow controlled access from trusted frontend clients.

#### 👛 Environment-based Configuration
With dotenv, all environment secrets (API keys, DB URIs, tokens) are securely managed and never hard-coded.

---

🧱 Tech Stack

✅ Backend Framework: Node.js + Express.js

✅ Database: MongoDB

✅ Data Modeling: mongoose ORM

✅ Authentication: JWT + bcrypt

✅ Media Management: ImageKit

✅ Security: Helmet + Express Rate Limit + Cookie Parser

✅ Payment Gateways: Stripe + PayPal

✅ Environment Variables: dotenv

✅ API Communication: RESTful JSON-based architecture

---

### 🗄️ Data Modeling Explanation

The BSK-TV backend uses Mongoose to structure and enforce data integrity. Each model is designed for clarity, modularity, and scalability.

Example Models:

**User**: stores credentials, subscriptions, and multiple profiles

**Video**: metadata, streaming URL, genre, thumbnail, and analytics

**Payment**: userId, gateway (Stripe/PayPal), amount, transactionId, currency

**Subscription**: plan details, billing cycles, and active users

**Watch History**: separate collection to track views and progress

---

### 🧰 API Security Highlights

**Helmet**: Adds HTTP headers for enhanced API protection

**Rate Limiting**: Throttles requests to prevent abuse

**CORS**: Only allows whitelisted frontend domains

**JWT**: Authenticates each API request securely

**bcrypt**: Encrypts user passwords before storage

### 💻 Project Goal

To build a secure, modular, and high-performance video streaming backend that can handle millions of requests efficiently, integrate seamlessly with payment gateways, and provide a personalized experience for every user profile.

### 🧪 Development Phase

The BSK-TV backend is actively under development.
Below are the features that have already been implemented and tested in the current phase with their respective dates:

### ✅ Completed Features

**📅 29th October, 2025**
#### Feature: 👥 Multi-Profile System
Setup multiple user profiles under a single account, each maintaining independent watch history, watch list, preferences, likes, and dislikes.
Extras: Profile creation, updation, deletion, login, logout etc.

---

**📅 30th October, 2025**
#### Feature: 🎥 Add Video To Watch History & Watch List

Each profile maintains its own personalized viewing and saved content records.

🕒 **Watch History** — Whenever a profile watches any video, it is automatically added to that specific profile’s watch history. This allows users to easily revisit previously watched movies or shows.

📌 **Watch List** — Profiles can manually add any video to their watch list for later viewing. The same videos can also be removed anytime at the user’s discretion.

🧹 **Model-Level Cleanup** — A background cleanup mechanism is implemented at the model level.
If an admin deletes a video from the platform (via the dashboard), that video is automatically removed from all user profiles’ watch lists and histories, ensuring data consistency across the entire system.

---

**📅 31st October, 2025**

#### Feature: 👍👎 Video Like & Dislike System

Implemented fully interactive like–dislike mechanism to enhance engagement and user feedback on each video.

👍 **Like Action** — When a user likes a video, the like count increases instantly.
If the same user had previously disliked the video, their dislike is automatically removed and replaced with a like.

👎 **Dislike Action** — Similarly, if a user dislikes a video, the dislike count increases, and any existing like from that profile is removed.

🔄 **Toggle Behavior** — Liking or disliking the same video again toggles (removes) the previous reaction, keeping user interaction clean and consistent.

🧠 **Smart State Management** — Each profile maintains its own reaction state to ensure accurate counts even when multiple profiles exist under one account.

---

**📅 1st November, 2025**

#### Feature: 💳 Stripe Payment Gateway Integration

Implemented a secure and seamless Stripe payment system to manage user subscriptions and access control.

💰 **Stripe Integration** — Users can subscribe to **Monthly** or **Yearly** plans using Stripe’s hosted checkout for a safe and smooth payment experience.

🧾 **Subscription Tracking** — Every successful payment automatically activates a subscription with its respective start and end date, depending on the selected plan (e.g., monthly, yearly).

🧠 **Access Control Middleware** — A custom Express middleware verifies whether a user’s current subscription is active before granting access to Video APIs and video content.

🚫 **Expired Subscriptions** — If a user’s subscription has expired, the middleware immediately updates the subscription flag in the database to `false` and blocks access to restricted routes, ensuring proper content protection.

---

**📅 2nd November, 2025**

#### Feature: 🅿️ PayPal Payment Gateway Integration

Added full PayPal payment support alongside Stripe to provide users with flexible and globally trusted payment options.

💳 **Dual Gateway Support** — Integrated PayPal Checkout for users who prefer wallet-based or one-click payments, ensuring greater accessibility and convenience.

🧾 **Order Creation & Capture Flow** — Implemented server-side APIs to create PayPal orders, redirect users for approval, and capture transactions securely upon confirmation.

🔁 **Dynamic Environment Switching** — Automatically switches between Sandbox and Live PayPal environments based on NODE_ENV, enabling safe testing during development and real payments in production.

🧠 **Subscription Activation** — Once payment is captured, the backend automatically activates the corresponding plan by storing the subscription details (gateway, plan, start date, end date, and status) in the user document.

🚫 **Payment Failure Handling** — Added cancellation route to handle declined or aborted payments gracefully, ensuring consistent user experience and system stability.

---

**📅 5th November, 2025**

#### Feature: 🛡️ Enhanced Authentication & Admin Panel Setup

Strengthened authentication architecture and expanded admin-side functionality for better security and management control.

🔑 **Dual Secret Middleware System** — Implemented two distinct JWT secrets for `profile` and `admin` logins, ensuring that both roles are verified using separate signatures for enhanced token isolation and security.

✅ **Persistent Login Verification** — Added a dedicated `isAuthenticated` endpoint that validates user tokens after page refresh. Once verified, it returns a success flag along with the same payload and access token — allowing seamless session continuity without re-login.

🧰 **Security Reinforcement** — Improved middleware logic to strictly validate access tokens, preventing cross-role access and unauthorized token reuse.

🔎 **Admin Panel Setup** — Designed and implemented the complete admin panel structure including Login Page and Dashboard, perfectly aligned with the main application's theme colors for a consistent UI/UX experience.

🎨 **UI Consistency** — Ensured visual cohesion between admin and user interfaces, maintaining brand aesthetics while segmenting functionality clearly for administrative access.

---

**📅 7th November, 2025**

#### Feature 🤖 AI-Powered Recommended Videos

Introduced an intelligent video recommendation system that dynamically personalizes content suggestions for each profile.

🎯 **Personalized Recommendations** — Profiles now receive tailored video suggestions based on their individual likes, watch history, and genre preferences, delivering a more engaging and relevant viewing experience.

🧠 **Smart Aggregation Logic** — Implemented an optimized **MongoDB aggregation pipeline** that analyzes a user’s liked genres and viewing behavior to fetch similar content while filtering out already-watched or liked videos.

⚡ **Performance Optimized** — Leveraged **$rand** and **$match** operators within the aggregation for randomized yet precise recommendations, ensuring freshness and diversity in every result set.

🔐 **Profile-Aware Context** — Each recommendation query is securely tied to the authenticated profile’s unique ObjectId, maintaining strict isolation between user contexts and preventing data crossover.

🎥 **Next-Level Engagement** — This feature marks the foundation of an adaptive recommendation engine, paving the way for future AI-driven personalization such as trending, similarity scoring, and behavioral clustering.

---

**📅 10th November, 2025**

#### Feature 🎬 Liked Videos, Featured Videos & Top Trending

Introduced three major content discovery features to enhance engagement and improve video exploration across all profiles.

❤️ **Liked Videos Section** — Added a dedicated space where users can instantly access all videos they’ve liked. This creates a personalized hub for favorite content, making rewatching and sharing effortless.

⭐ **Featured Videos Spotlight** — Implemented a curated selection of featured content, allowing admins to highlight special releases, exclusives, or editor’s picks. These videos are dynamically fetched and displayed across the homepage for maximum visibility.

🔥 **Top Trending Algorithm** — Designed a smart sorting system using MongoDB aggregation to rank videos based on views, likes, and upload recency. This ensures that the most popular and recent videos surface first, delivering a Netflix-style trending experience.

⚙️ **Unified Performance Layer** — All three modules utilize optimized MongoDB queries with selective projections and aggregation pipelines for fast response times and scalability across large datasets.

📈 **Boosted Engagement** — These features collectively enrich the content ecosystem, empowering users to explore what’s popular, what’s curated, and what they personally love — all in one seamless interface.

### 🏁 Conclusion

BSK-TV Backend stands as the core engine of a next-gen entertainment platform —
optimized for scalability, built with modern security practices, and designed to deliver streaming content with excellence.
