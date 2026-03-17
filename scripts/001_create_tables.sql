-- Create disaster reports table
CREATE TABLE IF NOT EXISTS public.disaster_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  disaster_type TEXT NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  image_url TEXT,
  urgency_level TEXT DEFAULT 'low',
  ai_classification TEXT,
  created_by TEXT DEFAULT 'anonymous',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  status TEXT DEFAULT 'pending'
);

ALTER TABLE public.disaster_reports ENABLE ROW LEVEL SECURITY;

-- Add public select policy for disaster reports to ensure volunteers can see reports
CREATE POLICY "Anyone can view disaster reports" ON public.disaster_reports
  FOR SELECT USING (TRUE);

CREATE POLICY "Anyone can create reports" ON public.disaster_reports
  FOR INSERT WITH CHECK (TRUE);

CREATE POLICY "Users can update their own reports" ON public.disaster_reports
  FOR UPDATE USING (auth.uid()::text = created_by OR created_by = 'anonymous');

-- Create volunteers table
CREATE TABLE IF NOT EXISTS public.volunteers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  availability BOOLEAN DEFAULT TRUE,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view volunteers" ON public.volunteers
  FOR SELECT USING (TRUE);

CREATE POLICY "Volunteers can update their own profile" ON public.volunteers
  FOR UPDATE USING (auth.uid() = id);

-- Allow new volunteers to insert their own profile during signup
CREATE POLICY "Volunteers can insert their profile" ON public.volunteers
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Create volunteer assignments table
CREATE TABLE IF NOT EXISTS public.assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  disaster_report_id UUID REFERENCES public.disaster_reports(id) ON DELETE CASCADE,
  volunteer_id UUID REFERENCES public.volunteers(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending',
  assigned_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.assignments ADD CONSTRAINT unique_volunteer_disaster UNIQUE(disaster_report_id, volunteer_id);

CREATE POLICY "Volunteers can view their assignments" ON public.assignments
  FOR SELECT USING (auth.uid() = volunteer_id);

CREATE POLICY "Volunteers can insert assignments" ON public.assignments
  FOR INSERT WITH CHECK (auth.uid() = volunteer_id);

CREATE POLICY "Volunteers can update their assignments" ON public.assignments
  FOR UPDATE USING (auth.uid() = volunteer_id);

-- Create action logs table for admin
CREATE TABLE IF NOT EXISTS public.action_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE public.action_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can view all logs" ON public.action_logs
  FOR SELECT USING (auth.jwt() ->> 'email' = 'aliveisalive8354@gmail.com');

CREATE POLICY "Admin can insert logs" ON public.action_logs
  FOR INSERT WITH CHECK (auth.jwt() ->> 'email' = 'aliveisalive8354@gmail.com');

-- Add storage bucket policies to allow anonymous uploads
-- Create disaster-images bucket policy for public uploads
CREATE POLICY "Allow anonymous uploads" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'disaster-images'
  );

CREATE POLICY "Allow public read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'disaster-images'
  );

-- End of bucket policies
