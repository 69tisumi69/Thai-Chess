import pyffish as sf, random, subprocess, json
random.seed(5)
sp=sf.start_fen('makruk'); fens=[]
def perft(f,d):
    l=sf.legal_moves('makruk',f,[])
    return len(l) if d==1 else sum(perft(sf.get_fen('makruk',f,[m]),d-1) for m in l)
for g in range(60):
    mv=[]; f=sp
    for i in range(random.randint(0,160)):
        l=sf.legal_moves('makruk',f,[])
        if not l: break
        f=sf.get_fen('makruk',f,[random.choice(l)])
    fens.append(f)
out=[[f,perft(f,3) if sf.legal_moves('makruk',f,[]) else 0] for f in fens]+[[sp,perft(sp,3)]]
json.dump(out,open('../test/perft.json','w'))
