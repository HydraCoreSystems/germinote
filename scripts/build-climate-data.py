#!/usr/bin/env python3
"""Builds the bundled climate tables from public sources. Runs in GitHub Actions.
Sources and terms are recorded in docs/data-sources.md."""
import csv, io, json, re, sys, tarfile, urllib.request

UA = {"User-Agent": "GerminoteDataBuild (https://github.com/HydraCoreSystems/germinote)"}
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r:
        return r.read()

BASE = "https://www.ncei.noaa.gov/data/normals-annualseasonal/1991-2020/"
def find_tar():
    page = get(BASE + "archive/").decode()
    names = re.findall(r'href="([^"]*by-station[^"]*\.tar\.gz)"', page)
    if not names: sys.exit("no by-station archive listed")
    return BASE + "archive/" + sorted(names)[-1]

def doy(v):
    m = re.match(r"\s*(\d\d)/(\d\d)\s*$", v or "")
    if not m: return None
    month, day = int(m[1]), int(m[2])
    return [0,31,59,90,120,151,181,212,243,273,304,334][month-1] + day

def stations():
    url = find_tar(); print("normals:", url)
    out = []
    with tarfile.open(fileobj=io.BytesIO(get(url)), mode="r:gz") as tar:
        for m in tar:
            if not m.isfile() or not m.name.endswith(".csv"): continue
            rows = list(csv.DictReader(io.TextIOWrapper(tar.extractfile(m), "utf-8")))
            if not rows: continue
            r = rows[0]
            def dates(kind, t):
                return [doy(r.get(f"ANN-TMIN-PRB{kind}-T{t}FP{p}")) for p in (90, 50, 10)]
            # spring: [early, average, late] = P90, P50, P10. fall: P10 is the early date.
            s = {t: dates("LST", t) for t in (36, 32, 28)}
            f = {t: dates("FST", t)[::-1] for t in (36, 32, 28)}
            if None in s[32] or None in f[32]: continue
            full = lambda a: a if None not in a else 0
            out.append([r["STATION"], r["NAME"].split(",")[0].title(), round(float(r["LATITUDE"]),3), round(float(r["LONGITUDE"]),3),
                        round(float(r["ELEVATION"] or 0)), s[32], f[32], full(s[36]), full(f[36]), full(s[28]), full(f[28])])
    if len(out) < 2000: sys.exit(f"only {len(out)} stations parsed")
    return out

def zones():
    url = "https://prism.oregonstate.edu/phzm/data/2023/phzm_us_zipcode_2023.csv"
    extra = [url.replace("us_zipcode", p) for p in ()]
    out = {}
    for u in [url, url.replace("_us_", "_ak_"), url.replace("_us_", "_hi_"), url.replace("_us_", "_pr_")]:
        try: text = get(u).decode("utf-8-sig")
        except Exception as e: print("zone file skipped", u, e); continue
        for row in csv.DictReader(io.StringIO(text)):
            out[row["zipcode"].zfill(5)] = row["zone"]
    if len(out) < 30000: sys.exit(f"only {len(out)} zone rows")
    return out

def soil():
    base = "https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/stations"
    for q in ["?stationTriplets=*:*:SCAN&activeOnly=true", "?stationTriplets=*:*:SCAN", "?networkCodes=SCAN", ""]:
        try: data = json.loads(get(base + q))
        except Exception as e: print("soil query failed", q, e); continue
        out = [[d["stationTriplet"], d["name"], round(d["latitude"],3), round(d["longitude"],3)]
               for d in data if d.get("networkCode") == "SCAN" and str(d.get("endDate","2100"))[:4] >= "2027"]
        if len(out) >= 50: return out
        print("soil query too small", q, len(out), len(data))
    sys.exit("no soil stations")

import os
os.makedirs("assets/data", exist_ok=True)
def dump(name, obj):
    with open(f"assets/data/{name}.json", "w") as f: json.dump(obj, f, separators=(",", ":"))
    print(name, len(obj))

dump("stations", stations())
dump("zones", zones())
dump("soil-stations", soil())
# One real response sample, kept so the app's parser is written against the live shape.
trip = "2031:IN:SCAN"
try:
    sample = get("https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?stationTriplets=" + soil()[0][0] + "&elements=STO:-4&duration=DAILY&beginDate=-3&endDate=0")
    open("assets/data/soil-sample.txt", "wb").write(sample[:4000])
    nws = get("https://api.weather.gov/points/41.0793,-85.1394")
    open("assets/data/nws-points-sample.txt", "wb").write(nws[:4000])
    p = json.loads(nws)["properties"]
    open("assets/data/nws-grid-sample.txt", "wb").write(get(p["forecastGridData"])[:6000])
except Exception as e:
    print("sample skipped", e)
