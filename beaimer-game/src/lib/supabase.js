import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://jxtsafqyuifqmfghcohp.supabase.co'
const supabaseKey = 'sb_publishable_U2SKVQWr8nB0rhW2eg5scQ_VlAwKrBb'

export const supabase = createClient(supabaseUrl, supabaseKey)
