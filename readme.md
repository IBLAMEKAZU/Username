# Username Under Me — Setup Guide

## Quick Start

```bash
npm install
node server.js
```
Server runs at http://localhost:3000

## Admin Panel
Go to: http://localhost:3000/admin.html
Default password: **admin123** (change it immediately in General > Settings)

## Setup Steps

### 1. Razorpay Setup
- Go to Admin → Razorpay
- Paste your Key ID and Key Secret
- For AutoPay: create a Plan in Razorpay Dashboard, paste the Plan ID
- Click "Save & Apply Instantly" — no restart needed

### 2. Add Usernames
- Go to Admin → Usernames
- Add each username with price and badge type
- Toggle availability on/off anytime

### 3. Payment Accounts
- Go to Admin → Payment Accounts
- Add your UPI ID (e.g. yourname@ybl)
- Optionally add bank account details

### 4. AutoPay Setup
- Razorpay AutoPay works like Zomato/Swiggy
- User gets a UPI mandate request in their app
- They approve with their PIN — you never see the PIN
- RBI-regulated, completely legal

## File Structure
```
├── index.html      — Main storefront
├── admin.html      — Admin panel
├── success.html    — Post-payment success page
├── server.js       — Express backend
├── db.json         — Local database (all settings stored here)
└── package.json
```

## Deploying
Works on any Node.js host: Railway, Render, VPS, etc.
Set PORT environment variable if needed.
