import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function check() {
    console.log("Checking Supabase contents...");
    const { data, error } = await supabase.from('news_items').select('*').eq('status', 'draft');
    if (error) console.error(error);
    console.log(`Found ${data?.length || 0} drafts.`);
    data?.forEach(d => console.log(`- [${d.quality_score}] ${d.title}`));
}
check();
