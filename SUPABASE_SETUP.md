# ⚡ Supabase Setup Guide — DGI LeetCode Tracker

Follow these simple steps to connect your Supabase project and enable cloud synchronization across all devices.

---

## Step 1: Create the Database Table

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Open your project -> Click **SQL Editor** on the left menu.
3. Paste the following SQL script and click **RUN**:

```sql
-- 1. Create user_progress table
create table if not exists public.user_progress (
  user_id uuid references auth.users not null primary key,
  solved_problems text[] default '{}',
  bookmarked_problems text[] default '{}',
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- 2. Enable Row Level Security (RLS)
alter table public.user_progress enable row level security;

-- 3. Create RLS Policies so users can only access their own data
create policy "Users can view their own progress" 
  on public.user_progress for select 
  using (auth.uid() = user_id);

create policy "Users can insert/update their own progress" 
  on public.user_progress for insert 
  with check (auth.uid() = user_id);

create policy "Users can update their own progress" 
  on public.user_progress for update 
  using (auth.uid() = user_id);
```

---

## Step 2: Obtain your API Credentials

1. In Supabase Dashboard, go to **Project Settings** (gear icon at the bottom left) -> **API**.
2. Copy:
   - **Project URL** (e.g. `https://xyzwhatever.supabase.co`)
   - **anon public Key** (starts with `eyJh...`)

---

## Step 3: Add Credentials to Local & Vercel Environments

### For Local Development:
Open `.env` in the root folder and paste your keys:
```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-actual-anon-key-here
```

### For Live Vercel Deployment:
1. Go to your [Vercel Project Dashboard](https://vercel.com).
2. Go to **Settings** -> **Environment Variables**.
3. Add:
   - Name: `VITE_SUPABASE_URL`, Value: `your-project-url`
   - Name: `VITE_SUPABASE_ANON_KEY`, Value: `your-anon-key`
4. Re-deploy your Vercel project!
