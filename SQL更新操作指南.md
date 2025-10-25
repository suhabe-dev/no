# SQL 更新操作指南 - 修改产品图片

## 🎯 快速访问

### 您的 Supabase 项目信息

**项目 URL：** https://uwcrnkmutsifjpbaycyo.supabase.co

**SQL 编辑器直达链接：**
👉 https://supabase.com/dashboard/project/uwcrnkmutsifjpbaycyo/sql/new

---

## 📍 第一步：访问 SQL 编辑器

### 方法 1：直接访问（推荐）

点击上面的 SQL 编辑器直达链接，或访问：
```
https://supabase.com/dashboard/project/uwcrnkmutsifjpbaycyo/sql/new
```

### 方法 2：通过控制台导航

1. 访问 Supabase 控制台：https://supabase.com/dashboard
2. 选择您的项目（项目 ID: `uwcrnkmutsifjpbaycyo`）
3. 在左侧菜单找到 **SQL Editor**（SQL 编辑器）
4. 点击 **New query**（新查询）

---

## 📝 第二步：执行 SQL 更新

### 场景 A：修改已有产品的图片

#### 1. 查看当前所有产品

先查看一下现有的产品数据：

```sql
-- 查看农产品销售的所有产品
SELECT id, name, category, image_url
FROM products
ORDER BY category, name;
```

点击右下角的 **RUN** 按钮执行。

#### 2. 更新单个产品图片

假设您想修改"有机西红柿"的图片：

```sql
-- 更新"有机西红柿"的图片
UPDATE products
SET image_url = 'https://images.pexels.com/photos/5966630/pexels-photo-5966630.jpeg'
WHERE name = '有机西红柿';

-- 查看更新结果
SELECT name, image_url FROM products WHERE name = '有机西红柿';
```

#### 3. 批量更新多个产品图片

```sql
-- 批量更新多个产品的图片
UPDATE products
SET image_url = CASE name
  WHEN '有机西红柿' THEN 'https://images.pexels.com/photos/1327838/pexels-photo-1327838.jpeg'
  WHEN '精品黄瓜' THEN 'https://images.pexels.com/photos/2329440/pexels-photo-2329440.jpeg'
  WHEN '洛川红富士苹果' THEN 'https://images.pexels.com/photos/102104/pexels-photo-102104.jpeg'
  WHEN '烟台大樱桃' THEN 'https://images.pexels.com/photos/5966630/pexels-photo-5966630.jpeg'
  WHEN '五常大米' THEN 'https://images.pexels.com/photos/5794089/pexels-photo-5794089.jpeg'
  WHEN '武夷山岩茶' THEN 'https://images.pexels.com/photos/1638280/pexels-photo-1638280.jpeg'
  WHEN '草原牛肉' THEN 'https://images.pexels.com/photos/1539684/pexels-photo-1539684.jpeg'
  WHEN '农家土鸡蛋' THEN 'https://images.pexels.com/photos/1556707/pexels-photo-1556707.jpeg'
  ELSE image_url
END
WHERE name IN (
  '有机西红柿', '精品黄瓜', '洛川红富士苹果', '烟台大樱桃',
  '五常大米', '武夷山岩茶', '草原牛肉', '农家土鸡蛋'
);

-- 验证更新结果
SELECT name, image_url FROM products ORDER BY name;
```

---

### 场景 B：添加农资供应产品（带图片）

如果您的农资供应模块还没有数据，可以直接插入：

```sql
-- 插入农资供应产品数据
INSERT INTO agricultural_supplies (
  category, name, description, specifications, price,
  supplier, supplier_contact, image_url, purchase_link,
  usage_instructions, brand, selling_points, stock_quantity, unit, rating
) VALUES
  -- 种子类
  (
    'seeds', '东北玉米种子', '高产抗病优质玉米种子，适合东北地区种植',
    '包装: 500g/袋', 45.00, '东北种业有限公司', '400-123-4567',
    'https://images.pexels.com/photos/547263/pexels-photo-547263.jpeg',
    'https://item.taobao.com/example1',
    '播种前浸种12小时，播种深度3-5cm，株距30cm', '丰收王',
    ARRAY['高产稳产', '抗病性强', '适应性广'], 5000, '袋', 4.8
  ),
  (
    'seeds', '优质水稻种子', '优质高产水稻品种，米质优良',
    '包装: 1kg/袋', 68.00, '江南种业集团', '400-234-5678',
    'https://images.pexels.com/photos/1537635/pexels-photo-1537635.jpeg',
    'https://item.taobao.com/example2',
    '育秧温度保持25-30°C，移栽株行距20×30cm', '稻香源',
    ARRAY['米质优良', '产量高', '抗倒伏'], 3000, '袋', 4.7
  ),

  -- 化肥类
  (
    'fertilizer', '复合肥料-高效氮磷钾', '通用型复合肥，适合各种作物使用',
    '规格: 40kg/袋, N-P-K: 15-15-15', 120.00, '中化农业服务有限公司', '400-345-6789',
    'https://images.pexels.com/photos/5699431/pexels-photo-5699431.jpeg',
    'https://item.taobao.com/example3',
    '基肥每亩40-50kg，追肥每亩20-30kg，均匀撒施后浇水', '中化肥业',
    ARRAY['养分均衡', '速效长效结合', '提高产量'], 10000, '袋', 4.9
  ),
  (
    'fertilizer', '有机生物肥', '纯有机肥料，改良土壤，绿色环保',
    '规格: 25kg/袋', 85.00, '绿洲有机农业', '400-456-7890',
    'https://images.pexels.com/photos/4505447/pexels-photo-4505447.jpeg',
    'https://item.taobao.com/example4',
    '作基肥使用，每亩100-150kg，翻耕入土', '沃土源',
    ARRAY['纯有机', '改良土壤', '增产提质'], 8000, '袋', 4.8
  ),

  -- 农药类
  (
    'pesticide', '高效杀虫剂-螨虫净', '广谱杀虫剂，对多种害虫有效',
    '规格: 500ml/瓶', 38.00, '绿保农药科技', '400-567-8901',
    'https://images.pexels.com/photos/2820884/pexels-photo-2820884.jpeg',
    'https://item.taobao.com/example5',
    '稀释1000-1500倍喷雾，7-10天一次，连续使用2-3次', '虫克星',
    ARRAY['广谱高效', '低毒环保', '持效期长'], 6000, '瓶', 4.6
  ),
  (
    'pesticide', '植物杀菌剂-病害克', '预防和治疗多种植物病害',
    '规格: 1kg/袋', 65.00, '安全植保科技', '400-678-9012',
    'https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg',
    'https://item.taobao.com/example6',
    '稀释800-1000倍喷雾，发病前或初期使用效果最佳', '菌克威',
    ARRAY['内吸传导', '保护治疗', '安全高效'], 4000, '袋', 4.7
  ),

  -- 农具类
  (
    'tools', '不锈钢锄头', '高强度不锈钢材质，耐用防锈',
    '规格: 头宽20cm, 柄长120cm', 45.00, '农安工具制造', '400-789-0123',
    'https://images.pexels.com/photos/2132250/pexels-photo-2132250.jpeg',
    'https://item.taobao.com/example7',
    '用于翻土、除草、开沟等作业，使用后清洁保养', '农安牌',
    ARRAY['不锈钢材质', '坚固耐用', '人体工学设计'], 2000, '把', 4.5
  ),
  (
    'tools', '多功能园艺剪', '专业果树修剪工具，省力高效',
    '规格: 刀刃长5cm, 总长20cm', 78.00, '园艺大师工具', '400-890-1234',
    'https://images.pexels.com/photos/1301856/pexels-photo-1301856.jpeg',
    'https://item.taobao.com/example8',
    '适用于修剪枝条直径2cm以内的枝条，使用后涂抹防锈油', '修剪王',
    ARRAY['省力设计', '锋利耐用', '防滑手柄'], 3000, '把', 4.8
  );

-- 验证插入结果
SELECT category, name, image_url FROM agricultural_supplies ORDER BY category, name;
```

---

### 场景 C：添加农机租赁设备（带图片）

```sql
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
    '180马力四驱拖拉机，适合大面积农田作业', 800.00, 18000.00,
    '山东省潍坊市', '潍坊市寒亭区农机站',
    ARRAY['潍坊市区', '青州市', '寿光市', '诸城市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://images.pexels.com/photos/2252618/pexels-photo-2252618.jpeg',
    true, 200.00, 3, 'excellent',
    ARRAY['四轮驱动', '动力强劲', '操作简便', '省油高效'],
    '{"马力": "180hp", "驱动方式": "4WD", "燃油类型": "柴油", "工作效率": "30-50亩/天"}'::jsonb
  ),
  (
    'tillage', '旋耕机', 'XG-200',
    '2米宽幅旋耕机，适合中小型农田', 350.00, 8000.00,
    '河南省郑州市', '郑州市中牟县农机中心',
    ARRAY['郑州市区', '中牟县', '新郑市', '荥阳市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://images.pexels.com/photos/2252616/pexels-photo-2252616.jpeg',
    false, 0, 5, 'good',
    ARRAY['工作效率高', '耕深可调', '结构坚固'],
    '{"工作宽度": "2.0m", "耕深": "15-25cm", "刀片数": "32片", "配套动力": "60-80hp"}'::jsonb
  ),

  -- 播种机械
  (
    'planting', '玉米播种机', 'BZ-6',
    '6行精密播种机，播种均匀，深浅一致', 450.00, 10000.00,
    '吉林省长春市', '长春市九台区农机合作社',
    ARRAY['长春市区', '九台区', '德惠市', '农安县'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://images.pexels.com/photos/1595104/pexels-photo-1595104.jpeg',
    true, 150.00, 4, 'excellent',
    ARRAY['精密播种', '施肥一体', '行距可调', '效率高'],
    '{"行数": "6行", "行距": "40-70cm可调", "播深": "3-8cm", "工作效率": "20-30亩/小时"}'::jsonb
  ),
  (
    'planting', '水稻插秧机', 'CY-8',
    '8行乘坐式插秧机，适合水田作业', 600.00, 13000.00,
    '江苏省南京市', '南京市六合区农机站',
    ARRAY['南京市区', '六合区', '溧水区', '高淳区'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://images.pexels.com/photos/2889440/pexels-photo-2889440.jpeg',
    true, 180.00, 2, 'new',
    ARRAY['乘坐操作', '效率高', '行距精准', '插秧均匀'],
    '{"行数": "8行", "行距": "30cm", "株距": "12-22cm可调", "工作效率": "8-12亩/小时"}'::jsonb
  ),

  -- 收获机械
  (
    'harvesting', '小麦收割机', 'SG-4LZ-8',
    '大型联合收割机，收获清选一体化', 1200.00, 28000.00,
    '河北省石家庄市', '石家庄市藁城区农机服务中心',
    ARRAY['石家庄市区', '藁城区', '正定县', '栾城区'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months',
    'https://images.pexels.com/photos/2252617/pexels-photo-2252617.jpeg',
    true, 300.00, 2, 'excellent',
    ARRAY['收割清选一体', '效率高', '损失率低', 'GPS导航'],
    '{"割幅": "3.0m", "喂入量": "8kg/s", "粮仓容积": "5500L", "工作效率": "80-120亩/天"}'::jsonb
  ),
  (
    'harvesting', '玉米收割机', 'YM-4',
    '4行自走式玉米收割机', 1000.00, 24000.00,
    '黑龙江省哈尔滨市', '哈尔滨市双城区农机合作社',
    ARRAY['哈尔滨市区', '双城区', '五常市', '阿城区'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months',
    'https://images.pexels.com/photos/96715/pexels-photo-96715.jpeg',
    true, 280.00, 3, 'good',
    ARRAY['剥皮清选', '秸秆粉碎', '高效作业', '适应性强'],
    '{"行数": "4行", "行距": "50-70cm", "粮仓容积": "4000L", "工作效率": "20-30亩/小时"}'::jsonb
  ),

  -- 灌溉设备
  (
    'irrigation', '卷盘式喷灌机', 'JP-90',
    '自动卷盘喷灌系统，灌溉均匀', 380.00, 8500.00,
    '新疆维吾尔自治区乌鲁木齐市', '乌鲁木齐市米东区农机站',
    ARRAY['乌鲁木齐市区', '米东区', '昌吉市', '阜康市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://images.pexels.com/photos/2889440/pexels-photo-2889440.jpeg',
    false, 0, 6, 'excellent',
    ARRAY['自动卷盘', '节水高效', '覆盖面积大', '操作简便'],
    '{"喷灌宽度": "20-30m", "有效射程": "35-40m", "流量": "15-30m³/h", "覆盖面积": "20-30亩"}'::jsonb
  ),
  (
    'irrigation', '移动式水泵', 'SB-8',
    '大功率柴油水泵，适合农田灌溉', 200.00, 4500.00,
    '山西省太原市', '太原市晋源区农机服务站',
    ARRAY['太原市区', '晋源区', '清徐县', '小店区'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://images.pexels.com/photos/1595104/pexels-photo-1595104.jpeg',
    false, 0, 8, 'good',
    ARRAY['动力强劲', '移动方便', '省油耐用', '维护简单'],
    '{"功率": "15hp", "流量": "100m³/h", "扬程": "30m", "燃油类型": "柴油"}'::jsonb
  );

-- 验证插入结果
SELECT category, name, image_url FROM machinery ORDER BY category, name;
```

---

## 🔍 第三步：验证更新结果

### 1. 查询所有表的数据

```sql
-- 查看农产品销售
SELECT name, category, image_url FROM products ORDER BY category;

-- 查看农资供应
SELECT name, category, image_url FROM agricultural_supplies ORDER BY category;

-- 查看农机租赁
SELECT name, category, image_url FROM machinery ORDER BY category;
```

### 2. 测试图片链接

复制查询结果中的 `image_url`，在浏览器中打开，确认图片可以正常显示。

### 3. 刷新网站

在您的网站上刷新页面（按 F5 或 Ctrl+R），查看图片是否已更新。

---

## 💡 实用 SQL 命令速查

### 查看表结构

```sql
-- 查看 products 表结构
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'products'
ORDER BY ordinal_position;
```

### 统计数据

```sql
-- 统计每个模块的产品数量
SELECT '农产品销售' as 模块, COUNT(*) as 数量 FROM products
UNION ALL
SELECT '农资供应' as 模块, COUNT(*) as 数量 FROM agricultural_supplies
UNION ALL
SELECT '农机租赁' as 模块, COUNT(*) as 数量 FROM machinery;
```

### 批量删除（谨慎使用）

```sql
-- 删除特定产品（先查看再删除）
SELECT * FROM products WHERE name = '产品名称';
-- 确认无误后执行删除
DELETE FROM products WHERE name = '产品名称';
```

### 备份数据

```sql
-- 创建备份表
CREATE TABLE products_backup AS SELECT * FROM products;

-- 恢复数据（如果需要）
DELETE FROM products;
INSERT INTO products SELECT * FROM products_backup;
```

---

## ⚠️ 重要提示

### 执行前检查

1. ✅ 先用 `SELECT` 查询验证数据
2. ✅ 确认图片 URL 在浏览器中可以打开
3. ✅ 使用 `WHERE` 条件限制更新范围

### 常见错误

**错误 1：图片不显示**
- 检查 URL 是否正确
- 在浏览器中测试 URL

**错误 2：找不到数据**
- 使用 `SELECT * FROM 表名 LIMIT 10;` 查看现有数据
- 确认表名和字段名正确

**错误 3：权限问题**
- 确保您已登录 Supabase 控制台
- 检查是否选择了正确的项目

### 最佳实践

1. **先查后改**：先用 `SELECT` 查看数据，再用 `UPDATE` 修改
2. **小批量测试**：先更新一条数据测试，确认无误后再批量更新
3. **保留备份**：重要操作前先备份数据
4. **验证结果**：每次更新后立即查询验证

---

## 📞 需要帮助？

如果遇到问题：

1. 检查 SQL 语法是否正确（分号、引号等）
2. 查看 Supabase 控制台的错误信息
3. 确认您有数据库的写入权限
4. 验证图片 URL 是否可以访问

---

**文档版本：** 1.0
**创建时间：** 2025-10-22
**项目 ID：** uwcrnkmutsifjpbaycyo

🎉 祝您操作顺利！
