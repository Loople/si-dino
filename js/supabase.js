
import { createClient } from
  "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://micliitpxvrvuvowtiwd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_OKI3RfNcc0DAWxDyt6DoRA_5oWdoXxS";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  }
);
