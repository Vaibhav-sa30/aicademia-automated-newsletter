import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function check() {
    // Attempt to select 'type'. If it fails, fallback to selecting without it.
    let allItems = [];
    let hasTypeColumn = true;
    
    let { data, error } = await supabase
        .from('news_items')
        .select('id, title, type, status, quality_score, url')
        .order('created_at', { ascending: false });

    if (error && error.code === '42703') {
        console.warn("⚠️ Column 'type' does not exist in your database yet. Falling back to query without it.");
        hasTypeColumn = false;
        const fallbackResult = await supabase
            .from('news_items')
            .select('id, title, status, quality_score, url')
            .order('created_at', { ascending: false });
        
        if (fallbackResult.error) {
            console.error("Error fetching news items:", fallbackResult.error);
            return;
        }
        allItems = fallbackResult.data || [];
    } else if (error) {
        console.error("Error fetching news items:", error);
        return;
    } else {
        allItems = data || [];
    }

    console.log(`Total items in database: ${allItems.length}`);
    const types = {};
    const statuses = {};
    
    allItems.forEach(item => {
        let itemType = hasTypeColumn && item.type ? item.type : null;
        if (!itemType && item.url) {
            if (item.url.includes('lesswrong.com') || 
                item.url.includes('alignmentforum.org') || 
                item.url.includes('effectivealtruism.org')) {
                itemType = 'article';
            } else {
                itemType = 'paper (inferred)';
            }
        } else if (!itemType) {
            itemType = 'unknown';
        }
        
        types[itemType] = (types[itemType] || 0) + 1;
        statuses[item.status] = (statuses[item.status] || 0) + 1;
    });

    console.log("Types:", types);
    console.log("Statuses:", statuses);

    console.log("\nLast 15 items in DB:");
    allItems.slice(0, 15).forEach(item => {
        let itemType = hasTypeColumn && item.type ? item.type : null;
        if (!itemType && item.url) {
            if (item.url.includes('lesswrong.com') || 
                item.url.includes('alignmentforum.org') || 
                item.url.includes('effectivealtruism.org')) {
                itemType = 'article (inferred)';
            } else {
                itemType = 'paper (inferred)';
            }
        }
        console.log(`- [${item.status}] [${itemType}] [Score: ${item.quality_score}] ${item.title} (${item.url.substring(0, 40)})`);
    });

    console.log("\nTop 15 Published items:");
    const published = allItems.filter(item => item.status === 'published');
    published.slice(0, 15).forEach(item => {
        let itemType = hasTypeColumn && item.type ? item.type : null;
        if (!itemType && item.url) {
            if (item.url.includes('lesswrong.com') || 
                item.url.includes('alignmentforum.org') || 
                item.url.includes('effectivealtruism.org')) {
                itemType = 'article (inferred)';
            } else {
                itemType = 'paper (inferred)';
            }
        }
        console.log(`- [${itemType}] [Score: ${item.quality_score}] ${item.title}`);
    });
}

check();
