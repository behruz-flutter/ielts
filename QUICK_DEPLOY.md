# ⚡ QUICK DEPLOY - 3 Steps

## 1️⃣ Push to GitHub
```bash
git init
git add .
git commit -m "Ready to deploy"
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

## 2️⃣ Deploy on Vercel
1. Go to: **https://vercel.com/new**
2. Click **"Import Git Repository"**
3. Select your repo
4. Click **"Deploy"** (don't configure anything yet)

## 3️⃣ Add Environment Variables
After first deployment, go to **Settings → Environment Variables** and add:

```bash
DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your_turso_token
BETTER_AUTH_SECRET=any_random_32_char_string
BETTER_AUTH_URL=https://your-project.vercel.app
STRIPE_TEST_KEY=sk_test_your_key
AUTUMN_SECRET_KEY=your_autumn_key
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
OPENAI_API_KEY=sk-your_key
```

Then click **"Redeploy"** in Vercel dashboard.

---

## ✅ Done!

Your site is live at: `https://your-project.vercel.app`

**Test it**: Open the URL and try:
- Homepage ✓
- Register/Login ✓
- Take a test ✓
- View results ✓

---

## 🔥 Pro Tips

**Custom Domain**: Settings → Domains → Add `www.ieltsly.uz`

**Check Logs**: Deployments → Click latest → View Function Logs

**Update Code**: Just push to GitHub, auto-deploys!
```bash
git add .
git commit -m "Update"
git push
```

**Environment Variables**: Always redeploy after adding new variables!

---

Need detailed guide? See `DEPLOYMENT_GUIDE.md`