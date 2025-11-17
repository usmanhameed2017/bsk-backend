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

---

**📅 12th November, 2025**

#### Feature 🚀 TUS Resumable Upload Integration (Cloudflare Stream)

Successfully integrated TUS resumable upload support to enable fast, reliable, and interruption-proof video uploads directly from the admin dashboard.

**🔗 Resumable Upload URL Generation** — Added a backend workflow that securely generates a **TUS upload URL** using **Cloudflare Stream’s API**. This URL is returned to the frontend, enabling chunk-based uploading without needing to upload files through the server.

**📤 Direct Chunk Uploading** — Implemented a seamless uploader where the video is sent directly from the client to Cloudflare Stream in small chunks. If the connection drops, the upload resumes from the last completed chunk — ensuring zero data loss and maximum reliability.

**🔄 Seamless Dashboard Integration** — The entire upload lifecycle — from URL creation, chunk progress, resume support, to final completion — is fully integrated into the admin dashboard. Admins can monitor progress in real-time.

**⚙️ Optimized for Large Files** — Designed the upload pipeline to handle multi-GB videos efficiently using TUS protocol features like partial uploads, chunk offset validation, and automatic retries for unstable connections.

**🎯 End-to-End Automation** — Once the upload completes, Cloudflare automatically processes the video, and the backend saves the resulting videoId, metadata, and playback details — creating a smooth, fully automated workflow from upload to publish.

**📈 Reliable & Scalable** — This TUS-powered integration ensures admins can upload large media files faster, safer, and more reliably — delivering a professional-grade experience similar to YouTube Studio or Vimeo’s uploader.

---

**📅 13th November, 2025**

#### Feature 📊 Dynamic Analytics Dashboard with Chart.js

Developed a clean, optimized, responsive, and fully dynamic analytics dashboard powered by **Chart.js** and optimized data fetched for analytics through optimized MongoDB queries.

**📥 Optimized MongoDB Analytics Query** — Built a highly efficient aggregation pipeline to fetch all key analytics — including total users, total videos, daily signups, most views, most likes, category + genre stats. Each metric is processed server-side using selective projections and grouping to ensure fast responses even with large datasets.

**📌 Clean & Minimal Chart.js Design** — Implemented beautifully structured visualizations using Chart.js with a modern UI approach. The charts are rendered with smooth animations, rounded edges, and clear labels to ensure readability and a professional dashboard feel.

**🔄 Dynamic Data Binding** — Connected the aggregation results directly to the chart datasets. As soon as analytics data updates on the server, the charts automatically refresh with new values — no manual updates needed. This makes the dashboard fully reactive and always up-to-date.

**⚡ Real-Time Insights at a Glance** — Admins can now instantly view daily trends, top-performing videos, user growth, and other performance metrics in a visually clean format.

**📈 Enhanced Decision-Making** — This analytics dashboard empowers admin users with meaningful, real-time insights, helping them make data-driven decisions for content strategy, user engagement, and platform growth.

---

**📅 15th November, 2025**

#### Feature 🎥 Live Stream, RTMPS Streaming & WebRTC Playback Integration

Implemented a complete live streaming pipeline by integrating Live Inputs, RTMPS ingest, and WebRTC playback, enabling creators to stream in real time with ultra-low latency.

**📡 Live Inputs Integration** — Connected the backend with Cloudflare’s Live Inputs API to dynamically generate secure live inputs. Each live input creates a dedicated RTMPS ingest URL, allowing creators to broadcast directly from OBS, mobile streaming apps, or hardware encoders.

**🔗 Auto-Generated RTMPS Stream URL** — When a new live stream is initialized, the system automatically requests Cloudflare to generate an RTMPS URL along with a unique stream key. These credentials are returned to the dashboard, giving admins/creators an instant way to start broadcasting without manual configuration.

**⚙️ Seamless WebRTC Playback Setup** — Configured Cloudflare WebRTC playback endpoints, allowing viewers to watch livestreams in near-real-time with minimal delay. The frontend player uses the WebRTC playback URL to deliver a buffer-less streaming experience directly in the browser.

**🚀 Unified Streaming Flow** — From ingest to playback, the entire workflow is synchronized:

Creator starts stream → RTMPS sends live feed to Cloudflare

Cloudflare transcodes + distributes → WebRTC playback becomes active

Viewer opens the player → Real-time stream delivered instantly

**📈 Result: Real-Time Streaming, Fully Integrated** — The streaming module enables high-quality, low-latency live broadcasts, delivering a professional, scalable, and modern live streaming experience similar to YouTube Live or Twitch — but fully customized.

---

**📅 17th November, 2025**

#### Feature 🚀 Video Publishing Controls & Intelligent Device Detection for Payments

Today’s update introduces two powerful backend enhancements — a video publishing workflow and a smart device detector helper that improves payment flow handling across mobile, tablet, and web platforms.

**🎬 Video Publish/Unpublish System** — A dedicated publishing mechanism was implemented to give admins full control over what content goes live.

Added isPublished flag at the video level

Admins can publish/unpublish videos instantly from the dashboard

Regular users now only see published videos, while admins see all videos, ensuring a clean and moderated content library

Aggregation pipelines were updated to apply conditional filters based on the authenticated user's role

✨ This ensures a polished and professionally managed content release process across the platform.

**📱 Smart Device Detector for Payments** — To streamline the payment flow across different platforms, a device detection helper was built that identifies whether the incoming request is from: **Mobile** or **Desktop/Webview**

Using the incoming **User-Agent** header, the helper now classifies the device type and provides a clean, reusable result.

**💳 Improved Payment Handling** — By integrating the device detector into the Payment's callback logic:

Mobile users receive a JSON response for seamless in-app payment verification

Web/desktop users are redirected to the web origin using HTTP 303

Mobile WebView users can now be redirected back into the app using custom deep-link URIs.

This ensures a consistently smooth payment experience regardless of where the request originates.

---

### 🏁 Conclusion

BSK-TV Backend stands as the core engine of a next-gen entertainment platform —
optimized for scalability, built with modern security practices, and designed to deliver streaming content with excellence.