import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { AccountIdentity } from "@/lib/auth";
import { PaymentError } from "@/lib/ledger";
import { generateAuditHash } from "@/lib/hash";

export function scopedTransactions(actor: AccountIdentity): Prisma.TransactionWhereInput {
  if (actor.role === "OPERATOR") return {};
  if (!actor.walletId) throw new PaymentError(403, "Wallet is not linked.");
  return { OR: [{ senderId: actor.walletId }, { receiverId: actor.walletId }] };
}
export const refSelect = { id: true, name: true, phone: true } as const;
export function walletView(w: { id: string; name: string; phone: string; balance: Prisma.Decimal; avgTxAmount: Prisma.Decimal; openingBalance: Prisma.Decimal; createdAt: Date }) {
  return { id: w.id, name: w.name, phone: w.phone, balance: w.balance.toFixed(2),
    avgTxAmount: w.avgTxAmount.toFixed(2), openingBalance: w.openingBalance.toFixed(2), createdAt: w.createdAt.toISOString() };
}
export async function transactionRows(actor: AccountIdentity, where: Prisma.TransactionWhereInput,
  orderBy: Prisma.TransactionOrderByWithRelationInput[], skip: number, take: number) {
  const operator = actor.role === "OPERATOR";
  const rows = await prisma.transaction.findMany({
    where: { AND: [scopedTransactions(actor), where] }, orderBy, skip, take,
    include: {
      sender: { select: refSelect }, receiver: { select: refSelect }, riskFlag: true,
      ledgerEntries: operator ? true : { where: { walletId: actor.walletId! } },
    },
  });
  return rows.map(t => ({
    id: t.id, senderId: t.senderId, receiverId: t.receiverId, sender: t.sender, receiver: t.receiver,
    amount: t.amount.toFixed(2), status: t.status, riskScore: t.riskScore, riskReasons: t.riskReasons,
    deviceId: operator || t.senderId === actor.walletId ? t.deviceId : null,
    ipAddress: operator || t.senderId === actor.walletId ? t.ipAddress : null,
    auditHash: t.auditHash, apiLatency: t.apiLatency,
    auditVerified: t.status === "COMPLETED" ? t.auditHash === generateAuditHash({
      transactionId: t.id, senderId: t.senderId, receiverId: t.receiverId,
      amount: t.amount.toFixed(2), timestamp: t.createdAt.toISOString(),
    }) : null,
    riskFlag: t.riskFlag, createdAt: t.createdAt.toISOString(),
    ledgerEntries: t.ledgerEntries.map(e => ({
      id: e.id, walletId: e.walletId, type: e.type, amount: e.amount.toFixed(2),
      balanceBefore: e.balanceBefore.toFixed(2), balanceAfter: e.balanceAfter.toFixed(2),
    })),
  }));
}
export const newest: Prisma.TransactionOrderByWithRelationInput[] = [{ createdAt: "desc" }, { id: "desc" }];
function dateAt(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new PaymentError(400, "Invalid date.");
  const d = new Date(v + "T00:00:00+06:00");
  if (!Number.isFinite(d.getTime()) || new Date(d.getTime()+6*3600000).toISOString().slice(0,10)!==v)
    throw new PaymentError(400, "Invalid date.");
  return d;
}
function dateRange(p: URLSearchParams): { gte?: Date; lt?: Date } | undefined {
  const a=p.get("from"), b=p.get("to");
  if(!a&&!b)return undefined;
  const gte=a?dateAt(a):undefined, lt=b?new Date(dateAt(b).getTime()+86400000):undefined;
  if(gte&&lt&&gte>=lt)throw new PaymentError(400,"Start date must not be after end date.");
  return {...(gte?{gte}:{}),...(lt?{lt}:{})};
}
function moneyRange(p: URLSearchParams) {
  const parse=(v:string|null)=>{
    if(!v)return undefined;
    if(!/^\d{1,14}(?:\.\d{1,2})?$/.test(v))throw new PaymentError(400,"Invalid amount range.");
    return new Prisma.Decimal(v);
  };
  const gte=parse(p.get("min")),lte=parse(p.get("max"));
  if(gte&&lte&&gte.gt(lte))throw new PaymentError(400,"Minimum cannot exceed maximum.");
  return gte||lte?{...(gte?{gte}:{}),...(lte?{lte}:{})}:undefined;
}
function integer(v:string|null, fallback:number, max:number) {
  if(v==null||v==="")return fallback;
  if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v))||Number(v)<1||Number(v)>max)throw new PaymentError(400,"Invalid pagination.");
  return Number(v);
}
function scoreValue(v:string|null) {
  if(!v)return undefined;
  if(!/^\d{1,3}$/.test(v)||Number(v)>100)throw new PaymentError(400,"Risk score must be between 0 and 100.");
  return Number(v);
}
const match=(q:string)=>({contains:q,mode:"insensitive" as const});
function pageOf(total:number, requested:number, size:number) {
  const pages=Math.max(1,Math.ceil(total/size)),page=Math.min(requested,pages);
  return {total,page,pageSize:size,pages,skip:(page-1)*size};
}
export async function browseRecords(actor:AccountIdentity,p:URLSearchParams) {
  const kind=p.get("kind")??"transactions";
  if(!["wallets","recipients","accounts","transactions","risk"].includes(kind))throw new PaymentError(400,"Unknown list.");
  if(["wallets","accounts","risk"].includes(kind)&&actor.role!=="OPERATOR")throw new PaymentError(403,"Operator access required.");
  const q=(p.get("q")??"").trim().slice(0,100), requested=integer(p.get("page"),1,1000000), size=integer(p.get("size"),20,50);
  const sort=p.get("sort")??"",createdAt=dateRange(p);
  if(kind==="wallets"||kind==="recipients"){
    const balance=kind==="wallets"?moneyRange(p):undefined;
    const exclude=p.get("exclude")?.slice(0,128);
    const where:Prisma.WalletWhereInput={
      ...(q?{OR:[{id:match(q)},{name:match(q)},{phone:match(q)}]}:{}),
      ...(createdAt&&kind==="wallets"?{createdAt}:{}),...(balance?{balance}:{}),
      ...(exclude?{id:{not:exclude}}:{}),
    };
    const orderBy:Prisma.WalletOrderByWithRelationInput[] = kind==="wallets"&&sort==="balance-desc"?[{balance:"desc"},{id:"asc"}]:
      kind==="wallets"&&sort==="balance-asc"?[{balance:"asc"},{id:"asc"}]:
      kind==="wallets"&&sort==="newest"?[{createdAt:"desc"},{id:"asc"}]:[{name:sort==="name-desc"?"desc":"asc"},{id:"asc"}];
    const pg=pageOf(await prisma.wallet.count({where}),requested,size);
    const {skip,...meta}=pg;
    if(kind==="recipients"){
      const items=await prisma.wallet.findMany({where,orderBy,skip,take:size,select:refSelect});
      return {items,...meta};
    }
    const rows=await prisma.wallet.findMany({where,orderBy,skip,take:size});
    return {items:rows.map(walletView),...meta};
  }
  if(kind==="accounts"){
    const role=p.get("role")??"ALL";
    if(!["ALL","CUSTOMER","OPERATOR"].includes(role))throw new PaymentError(400,"Invalid role.");
    const where:Prisma.AccountWhereInput={
      ...(q?{OR:[{id:match(q)},{name:match(q)},{email:match(q)},{wallet:{is:{phone:match(q)}}}]}:{}),
      ...(role!=="ALL"?{role:role as "CUSTOMER"|"OPERATOR"}:{}),...(createdAt?{createdAt}:{}),
    };
    const pg=pageOf(await prisma.account.count({where}),requested,size);
    const {skip,...meta}=pg;
    const orderBy:Prisma.AccountOrderByWithRelationInput[]=sort==="name-asc"?[{name:"asc"},{id:"asc"}]:sort==="oldest"?[{createdAt:"asc"},{id:"asc"}]:[{createdAt:"desc"},{id:"desc"}];
    const rows=await prisma.account.findMany({where,orderBy,skip,take:size,
      select:{id:true,name:true,email:true,role:true,createdAt:true,wallet:{select:{id:true,phone:true,balance:true,openingBalance:true}}}});
    return {items:rows.map(a=>({...a,wallet:a.wallet?{...a.wallet,balance:a.wallet.balance.toFixed(2),openingBalance:a.wallet.openingBalance.toFixed(2)}:null})),...meta};
  }
  const status=p.get("status")??"ALL",review=p.get("review")??(kind==="risk"?"PENDING":"ALL");
  if(!["ALL","COMPLETED","OTP_REQUIRED","FLAGGED","FAILED"].includes(status))throw new PaymentError(400,"Invalid status.");
  if(!["ALL","PENDING","SAFE","FRAUD"].includes(review))throw new PaymentError(400,"Invalid review status.");
  const minScore=scoreValue(p.get("riskMin")),maxScore=scoreValue(p.get("riskMax"));
  if(minScore!==undefined&&maxScore!==undefined&&minScore>maxScore)throw new PaymentError(400,"Invalid risk score range.");
  const amount=moneyRange(p);
  const where:Prisma.TransactionWhereInput={
    ...(q?{OR:[{id:match(q)},{sender:{is:{OR:[{id:match(q)},{name:match(q)},{phone:match(q)}]}}},
      {receiver:{is:{OR:[{id:match(q)},{name:match(q)},{phone:match(q)}]}}},
      ...(/^\d{1,14}(?:\.\d{1,2})?$/.test(q)?[{amount:new Prisma.Decimal(q)}]:[])]}:{}),
    ...(status!=="ALL"?{status:status as "COMPLETED"|"OTP_REQUIRED"|"FLAGGED"|"FAILED"}:{}),
    ...(review!=="ALL"?{riskFlag:{is:{status:review as "PENDING"|"SAFE"|"FRAUD"}}}:kind==="risk"?{riskFlag:{isNot:null}}:{}),
    ...(createdAt?{createdAt}:{}),...(amount?{amount}:{}),
    ...(minScore!==undefined||maxScore!==undefined?{riskScore:{...(minScore!==undefined?{gte:minScore}:{}),...(maxScore!==undefined?{lte:maxScore}:{})}}:{}),
  };
  const pg=pageOf(await prisma.transaction.count({where:{AND:[scopedTransactions(actor),where]}}),requested,size);
  const {skip,...meta}=pg;
  const orderBy:Prisma.TransactionOrderByWithRelationInput[]=sort==="oldest"?[{createdAt:"asc"},{id:"asc"}]:
    sort==="amount-desc"?[{amount:"desc"},{id:"asc"}]:sort==="amount-asc"?[{amount:"asc"},{id:"asc"}]:
    sort==="risk-desc"?[{riskScore:"desc"},{createdAt:"desc"},{id:"desc"}]:newest;
  return {items:await transactionRows(actor,where,orderBy,skip,size),...meta};
}
