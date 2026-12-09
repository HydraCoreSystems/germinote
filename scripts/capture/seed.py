import json, sqlite3, sys
db, sample = sys.argv[1], json.load(open(sys.argv[2]))
con = sqlite3.connect(db)
tables = [r[0] for r in con.execute("select name from sqlite_master where type='table'")]
table = "catalystLocalStorage" if "catalystLocalStorage" in tables else "Storage"
for key, value in (("germinote.v1", sample["state"]), ("germinote.weather.v1", sample["weather"])):
    con.execute(f"insert or replace into {table} (key, value) values (?, ?)", (key, json.dumps(value)))
con.commit()
con.execute("pragma wal_checkpoint(TRUNCATE)")
con.close()
print("seeded", table)
