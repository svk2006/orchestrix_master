import json
import sqlite3

# 1. Define the Tech Domains you want Orchestrix to 'know'
TECH_DOMAINS = {
    'cs.AI': 'Artificial Intelligence',
    'cs.LG': 'Machine Learning',
    'cs.CR': 'Cybersecurity',
    'cs.RO': 'Robotics',
    'cs.NI': 'Networking/IoT',
    'cs.SE': 'Software Engineering',
    'cs.CV': 'Computer Vision'
}

# 2. Initialize the SQLite Database
db_name = "orchestrix_tech_base.db"
conn = sqlite3.connect(db_name)
cursor = conn.cursor()

# Create a table that mimics a real Research API response
cursor.execute('''
    CREATE TABLE IF NOT EXISTS papers (
        id TEXT PRIMARY KEY,
        title TEXT,
        abstract TEXT,
        authors TEXT,
        categories TEXT,
        update_date TEXT
    )
''')

# 3. Process the data (Streaming mode to save RAM)
limit_per_domain = 2000  # Adjust this based on how large you want the DB
counts = {domain: 0 for domain in TECH_DOMAINS}

print("Starting extraction... this may take a few minutes.")

with open('arxiv-metadata-oai-snapshot.json', 'r') as file:
    for line in file:
        paper = json.loads(line)
        paper_cats = paper['categories'].split()
        
        # Check if the paper belongs to our target tech categories
        for cat in paper_cats:
            if cat in TECH_DOMAINS and counts[cat] < limit_per_domain:
                cursor.execute('''
                    INSERT OR IGNORE INTO papers VALUES (?, ?, ?, ?, ?, ?)
                ''', (
                    paper['id'],
                    paper['title'].strip(),
                    paper['abstract'].strip(),
                    paper['authors'],
                    paper['categories'],
                    paper['update_date']
                ))
                counts[cat] += 1
                break # Move to next paper once categorized
        
        # Stop once we have enough data for all domains
        if all(count >= limit_per_domain for count in counts.values()):
            break

conn.commit()
conn.close()
print(f"Success! Database '{db_name}' created with {sum(counts.values())} tech papers.")