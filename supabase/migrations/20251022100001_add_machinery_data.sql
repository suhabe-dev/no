/*
  # 添加农机租赁设备数据

  添加拖拉机、收割机、播种机等设备信息
*/

-- 插入农机租赁设备数据
INSERT INTO machinery (
  category, name, model, description, daily_rate, monthly_rate,
  location, current_location, delivery_locations,
  available_from, available_to, image_url,
  requires_operator, operator_rate, available_quantity,
  condition, features, specifications
) VALUES
  -- 耕作机械
  (
    'tillage', '大型拖拉机', 'DT-1804',
    '180马力四驱拖拉机', 800.00, 18000.00,
    '山东省潍坊市', '潍坊市寒亭区农机站',
    ARRAY['潍坊市区', '青州市', '寿光市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/tractor.jpg',
    true, 200.00, 3, 'excellent',
    ARRAY['四驱', '动力强', '省油'],
    '{"马力": "180hp", "驱动": "4WD"}'::jsonb
  ),
  (
    'tillage', '旋耕机', 'XG-200',
    '2米宽幅旋耕机', 350.00, 8000.00,
    '河南省郑州市', '郑州市中牟县农机中心',
    ARRAY['郑州市区', '中牟县', '新郑市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/yang.png',
    false, 0, 5, 'good',
    ARRAY['效率高', '耕深可调', '坚固'],
    '{"宽度": "2.0m", "耕深": "15-25cm"}'::jsonb
  ),

  -- 播种机械
  (
    'planting', '玉米播种机', 'BZ-6',
    '6行精密播种机', 450.00, 10000.00,
    '吉林省长春市', '长春市九台区农机合作社',
    ARRAY['长春市区', '九台区', '德惠市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/bo.png',
    true, 150.00, 4, 'excellent',
    ARRAY['精密', '施肥一体', '行距可调'],
    '{"行数": "6行", "行距": "40-70cm"}'::jsonb
  ),
  (
    'planting', '水稻插秧机', 'CY-8',
    '8行乘坐式插秧机', 600.00, 13000.00,
    '江苏省南京市', '南京市六合区农机站',
    ARRAY['南京市区', '六合区', '溧水区'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/yang.png',
    true, 180.00, 2, 'new',
    ARRAY['乘坐操作', '效率高', '插秧均匀'],
    '{"行数": "8行", "行距": "30cm"}'::jsonb
  ),

  -- 收获机械
  (
    'harvesting', '小麦收割机', 'SG-4LZ-8',
    '大型联合收割机', 1200.00, 28000.00,
    '河北省石家庄市', '石家庄市藁城区农机中心',
    ARRAY['石家庄市区', '藁城区', '正定县'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months',
    'https://images.pexels.com/photos/1595108/pexels-photo-1595108.jpeg',
    true, 300.00, 2, 'excellent',
    ARRAY['收割清选', '效率高', 'GPS导航'],
    '{"割幅": "3.0m", "粮仓": "5500L"}'::jsonb
  ),
  (
    'harvesting', '玉米收割机', 'YM-4',
    '4行自走式玉米收割机', 1000.00, 24000.00,
    '黑龙江省哈尔滨市', '哈尔滨市双城区合作社',
    ARRAY['哈尔滨市区', '双城区', '五常市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months',
    'https://images.pexels.com/photos/163752/harvest-grain-combine-arable-farming-163752.jpeg',
    true, 280.00, 3, 'good',
    ARRAY['剥皮清选', '秸秆粉碎', '适应强'],
    '{"行数": "4行", "粮仓": "4000L"}'::jsonb
  ),

  -- 灌溉设备
  (
    'irrigation', '喷灌机', 'JP-90',
    '自动卷盘喷灌系统', 380.00, 8500.00,
    '新疆乌鲁木齐市', '乌鲁木齐米东区农机站',
    ARRAY['乌鲁木齐市区', '米东区', '昌吉市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/ji.png',
    false, 0, 6, 'excellent',
    ARRAY['自动卷盘', '节水', '覆盖广'],
    '{"宽度": "20-30m", "流量": "15-30m³/h"}'::jsonb
  ),
  (
    'irrigation', '移动水泵', 'SB-8',
    '大功率柴油水泵', 200.00, 4500.00,
    '山西省太原市', '太原市晋源区服务站',
    ARRAY['太原市区', '晋源区', '清徐县'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/beng.png',
    false, 0, 8, 'good',
    ARRAY['动力强', '移动便', '省油'],
    '{"功率": "15hp", "流量": "100m³/h"}'::jsonb
  );