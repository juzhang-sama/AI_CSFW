"""
修复预设问答中双重 JSON 序列化的问题
问题：question_pattern 存储为 '["[\\"电话\\", \\"联系方式\\"]"]' 而不是 '["电话", "联系方式"]'
"""
import sqlite3
import json

conn = sqlite3.connect('ai_expert.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute('SELECT * FROM preset_qa')
rows = cursor.fetchall()

print('=' * 60)
print('检查并修复双重 JSON 序列化问题')
print('=' * 60)

fixed_count = 0

for row in rows:
    row_id = row["id"]
    q_pattern = row["question_pattern"]
    
    try:
        # 第一次解析
        parsed = json.loads(q_pattern)
        
        if isinstance(parsed, list) and len(parsed) > 0:
            # 检查第一个元素是否还是 JSON 字符串
            first_item = parsed[0]
            if isinstance(first_item, str) and first_item.startswith('['):
                try:
                    # 尝试再次解析（说明是双重序列化）
                    inner_parsed = json.loads(first_item)
                    if isinstance(inner_parsed, list):
                        # 确认是双重序列化，需要修复
                        correct_json = json.dumps(inner_parsed, ensure_ascii=False)
                        print(f'\n[修复] ID={row_id}')
                        print(f'  原始: {q_pattern}')
                        print(f'  修复为: {correct_json}')
                        
                        cursor.execute(
                            'UPDATE preset_qa SET question_pattern = ? WHERE id = ?',
                            (correct_json, row_id)
                        )
                        fixed_count += 1
                except json.JSONDecodeError:
                    pass  # 不是双重序列化，跳过
    except json.JSONDecodeError:
        pass  # 不是 JSON 格式，跳过

conn.commit()
conn.close()

print('\n' + '=' * 60)
print(f'修复完成！共修复 {fixed_count} 条记录')
print('=' * 60)

