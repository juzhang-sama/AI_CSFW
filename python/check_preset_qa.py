import sqlite3
import json

conn = sqlite3.connect('ai_expert.db')
conn.row_factory = sqlite3.Row
cursor = conn.cursor()

cursor.execute('SELECT * FROM preset_qa')
rows = cursor.fetchall()

print('=' * 60)
print('数据库中的预设问答:')
print('=' * 60)

for row in rows:
    row_id = row["id"]
    prompt_id = row["prompt_id"]
    q_pattern = row["question_pattern"]
    answer = row["answer"]
    match_type = row["match_type"]
    is_active = row["is_active"]
    
    print(f'ID: {row_id}')
    print(f'Prompt ID: {prompt_id}')
    print(f'Question Pattern (原始): {q_pattern}')
    print(f'Answer: {answer}')
    print(f'Match Type: {match_type}')
    print(f'Is Active: {is_active}')
    
    try:
        patterns = json.loads(q_pattern)
        print(f'Question Pattern (解析后): {patterns}')
    except:
        print(f'Question Pattern (非JSON): {q_pattern}')
    print('-' * 40)

conn.close()

