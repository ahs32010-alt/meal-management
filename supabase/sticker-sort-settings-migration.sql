-- ============================================================================
-- Sticker Sort Settings — حفظ إعدادات فرز ستيكرات الغداء والعشاء للجميع
--
-- كانت محفوظة في متصفح كل جهاز فقط (تضيع مع جهاز/متصفح ثاني أو مسح البيانات):
--   • tier_options_sort — فرز كل قسم (الأنظمة / Ⓡ / المخصصة) بعدد خيارات
--                         الستيكر: 'none' | 'most' | 'least' (٣ قيم بالترتيب)
--   • within_sort       — الترتيب داخل النظام: 'default' | 'code' | 'villa'
--
-- يعتمد على: sticker-settings-migration.sql
-- ⚠️ آمن للتشغيل أكثر من مرة. لا يمسّ أي بيانات موجودة.
-- شغّله مرة واحدة في Supabase SQL Editor.
-- ============================================================================

alter table public.sticker_settings
  add column if not exists tier_options_sort text[],
  add column if not exists within_sort text;
