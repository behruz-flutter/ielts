# 🚀 Examy IELTS Platform - Deployment Guide

## Quick Deploy to Vercel (Recommended - 5 minutes)

### Step 1: Prepare Your Repository
```bash
# Initialize git if not already done
git init
git add .
git commit -m "Initial commit"

# Push to GitHub
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

### Step 2: Deploy to Vercel

1. **Go to Vercel**: https://vercel.com
2. **Click "Add New Project"**
3. **Import your GitHub repository**
4. **Configure Project**:
   - Framework Preset: **Next.js**
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Install Command: `npm install`

### Step 3: Add Environment Variables

In Vercel dashboard, go to **Settings → Environment Variables** and add:

```bash
# Database (Turso)
DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your_turso_token

# Authentication (Better Auth)
BETTER_AUTH_SECRET=your_secret_key_min_32_chars
BETTER_AUTH_URL=https://your-domain.vercel.app

# Payments (Stripe + Autumn)
STRIPE_TEST_KEY=sk_test_xxxxx
STRIPE_LIVE_KEY=sk_live_xxxxx
AUTUMN_SECRET_KEY=your_autumn_secret

# Storage (Supabase)
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# AI Analysis (OpenAI)
OPENAI_API_KEY=sk-xxxxx
```

### Step 4: Deploy!

Click **Deploy** button. Your site will be live in 2-3 minutes at:
`https://your-project.vercel.app`

---

## 📋 Environment Variables Checklist

Copy from your `.env` file:

- [ ] `DATABASE_URL` - Your Turso database URL
- [ ] `TURSO_AUTH_TOKEN` - Turso authentication token
- [ ] `BETTER_AUTH_SECRET` - Random 32+ character string
- [ ] `BETTER_AUTH_URL` - Your production URL (https://yourdomain.com)
- [ ] `STRIPE_TEST_KEY` - Stripe test secret key (sk_test_...)
- [ ] `STRIPE_LIVE_KEY` - Stripe live secret key (sk_live_...)
- [ ] `AUTUMN_SECRET_KEY` - Autumn.js secret key
- [ ] `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- [ ] `OPENAI_API_KEY` - OpenAI API key for test analysis

---

## 🔧 Alternative: Manual Deployment

### Build Locally
```bash
npm install
npm run build
```

### Test Production Build
```bash
npm start
```

Access at: http://localhost:3000

---

## 🌐 Custom Domain Setup

1. **In Vercel Dashboard**:
   - Go to **Settings → Domains**
   - Add your domain: `examy.me` or `www.examy.me`

2. **In Your DNS Provider** (Cloudflare, Namecheap, etc.):
   
   Add these records:
   ```
   Type: A
   Name: @
   Value: 76.76.21.21
   TTL: Auto
   
   Type: CNAME
   Name: www
   Value: cname.vercel-dns.com
   TTL: Auto
   ```

3. **Wait 24-48 hours** for DNS propagation

---

## 🐛 Troubleshooting

### Problem 1: Build Fails - "Module not found"
**Fix**: 
```bash
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Problem 2: Environment Variables Not Working
**Fix**: 
- Ensure variables are added in Vercel dashboard
- Redeploy after adding new variables
- Check variable names match exactly (case-sensitive)

### Problem 3: Database Connection Error
**Fix**:
- Verify `DATABASE_URL` format: `libsql://[name].turso.io`
- Check `TURSO_AUTH_TOKEN` is correct
- Ensure Turso database is accessible from Vercel IPs

### Problem 4: Authentication Not Working
**Fix**:
- Update `BETTER_AUTH_URL` to production URL
- Generate new `BETTER_AUTH_SECRET` (32+ chars)
- Clear browser cookies and try again

### Problem 5: Stripe Payments Failing
**Fix**:
- Use `STRIPE_LIVE_KEY` for production
- Update Stripe webhook URLs to production domain
- Check Autumn config points to correct environment

### Problem 6: 500 Internal Server Error
**Fix**:
- Check Vercel deployment logs
- Verify all required environment variables are set
- Test API routes individually: `/api/status`

---

## 🔄 Rollback Instructions

### Rollback to Previous Deployment:
1. Go to **Vercel Dashboard → Deployments**
2. Find the working deployment
3. Click **⋯** (three dots)
4. Select **"Promote to Production"**

### Rollback via Git:
```bash
git log --oneline  # Find working commit hash
git revert <commit-hash>
git push origin main
```

---

## 📊 Post-Deployment Checklist

After deployment, test these features:

- [ ] Homepage loads correctly
- [ ] User registration works
- [ ] User login works
- [ ] Test selection displays
- [ ] Premium/pricing page works
- [ ] Payment processing works (Stripe)
- [ ] Test submission works (all 4 sections)
- [ ] Dashboard displays results
- [ ] Admin dashboard accessible
- [ ] API endpoints respond: `/api/status`

---

## 🚀 CI/CD with GitHub Actions (Optional)

Already configured! On every push to `main` branch, GitHub Actions will:
1. Install dependencies
2. Run build
3. Deploy to Vercel automatically

See `.github/workflows/deploy.yml` for configuration.

---

## 📞 Need Help?

- **Vercel Docs**: https://vercel.com/docs
- **Next.js Deployment**: https://nextjs.org/docs/deployment
- **Turso Docs**: https://docs.turso.tech
- **Better Auth**: https://www.better-auth.com/docs

---

## 🎉 You're Live!

Your IELTS platform is now deployed. Share it with students:
- Production URL: `https://your-project.vercel.app`
- Custom Domain: `https://examy.me` (after DNS setup)

**Next Steps**:
1. Add real IELTS test content
2. Monitor with Vercel Analytics
3. Set up error tracking (Sentry)
4. Configure backup strategy for database
5. Test payment flows thoroughly before going live