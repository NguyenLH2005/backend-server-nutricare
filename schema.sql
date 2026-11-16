-- ========================================================================
-- SCHEMA SQL CHO SUPABASE POSTGRESQL (NUTRICARE BACKEND)
-- HƯỚNG DẪN: Sao chép toàn bộ nội dung file này và dán vào mục SQL Editor 
-- trên trang quản trị Supabase Dashboard, sau đó nhấn "Run".
-- ========================================================================

-- 1. Bảng lưu trữ Tài khoản Người dùng (Google Auth)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    google_id VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Bảng lưu trữ Hồ sơ Dinh dưỡng (Backup từ máy người dùng)
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    dob VARCHAR(50),
    weight NUMERIC,
    height NUMERIC,
    gender VARCHAR(10),
    activity_factor NUMERIC,
    goal VARCHAR(50),
    medical_conditions JSONB DEFAULT '[]'::jsonb,
    medical_flags VARCHAR(10) DEFAULT '000000',
    allergies JSONB DEFAULT '[]'::jsonb,
    is_obesity_mode BOOLEAN DEFAULT FALSE,
    bmr NUMERIC,
    tdee NUMERIC,
    target_calories NUMERIC,
    budget_protein NUMERIC,
    budget_carb NUMERIC,
    budget_fat NUMERIC,
    budget_fiber NUMERIC,
    ceiling_sugar NUMERIC,
    ceiling_sodium NUMERIC,
    ceiling_sat_fat NUMERIC,
    ceiling_protein_kidney NUMERIC,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tự động thêm cột nếu bảng user_profiles đã được tạo từ trước (Migration an toàn)
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS allergies JSONB DEFAULT '[]'::jsonb;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS is_obesity_mode BOOLEAN DEFAULT FALSE;

-- 3. Bảng lưu trữ Lịch sử Tra cứu (Backup số liệu, text và ảnh nén Base64)
CREATE TABLE IF NOT EXISTS scan_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    local_id INTEGER,
    food_name VARCHAR(255) NOT NULL,
    weight NUMERIC,
    nutrition_data JSONB NOT NULL,
    main_group VARCHAR(255),
    original_image_base64 TEXT,
    food_image_base64 TEXT,
    label_image_base64 TEXT,
    ai_suggestion TEXT,
    serving_units NUMERIC,
    consumption_ratio NUMERIC DEFAULT 1.0,
    log_date VARCHAR(20),
    is_in_menu BOOLEAN DEFAULT FALSE,
    cooking_method VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tự động thêm cột lưu ảnh nén Base64 và gợi ý AI cho scan_history (Migration an toàn)
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS original_image_base64 TEXT;
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS food_image_base64 TEXT;
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS label_image_base64 TEXT;
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS ai_suggestion TEXT;
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS serving_units NUMERIC;
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS consumption_ratio NUMERIC DEFAULT 1.0;
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS log_date VARCHAR(20);
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS is_in_menu BOOLEAN DEFAULT FALSE;
ALTER TABLE scan_history ADD COLUMN IF NOT EXISTS cooking_method VARCHAR(50);

-- Tạo Index để tối ưu tốc độ truy vấn khi đồng bộ dữ liệu
CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id);
CREATE INDEX IF NOT EXISTS idx_scan_history_user_id ON scan_history(user_id);
CREATE INDEX IF NOT EXISTS idx_scan_history_local_id ON scan_history(user_id, local_id);
