import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { authError, requireAccount } from "@/lib/auth";
import { scopedTransactions, transactionRows, walletView, refSelect, newest } from "@/lib/query-lists";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
  try{
    const actor=await requireAccount(request),operator=actor.role==="OPERATOR",scope=scopedTransactions(actor);
    const p=request.nextUrl.searchParams,ids=[p.get("sender"),p.get("receiver")].filter((v):v is string=>!!v&&v.length<=128);
    const tracked=p.get("tracked"),detail=p.get("detail");
    const extraIds=[tracked,detail].filter((v):v is string=>!!v&&v.length<=128);
    const walletScope:Prisma.WalletWhereInput=operator?{}:{id:actor.walletId!};
    const walletOrder:Prisma.WalletOrderByWithRelationInput[]=[{name:"asc"},{id:"asc"}];
    const [baseWallets,selectedWallets,baseDirectory,selectedDirectory,recent,extras,groups,flagged,latency,walletTotals,pendingReviews,pendingCount,releasedCount,legacyCount,fraudCount,accountGroups]=await Promise.all([
      prisma.wallet.findMany({where:walletScope,orderBy:walletOrder,take:operator?20:1}),
      operator&&ids.length?prisma.wallet.findMany({where:{id:{in:ids}}}):[],
      prisma.wallet.findMany({orderBy:walletOrder,take:20,select:refSelect}),
      ids.length?prisma.wallet.findMany({where:{id:{in:ids}},select:refSelect}):[],
      transactionRows(actor,{},newest,0,100),
      extraIds.length?transactionRows(actor,{id:{in:extraIds}},newest,0,2):[],
      prisma.transaction.groupBy({where:scope,by:["status"],_count:{_all:true}}),
      prisma.transaction.aggregate({where:{AND:[scope,{status:"FLAGGED"}]},_sum:{amount:true}}),
      prisma.transaction.aggregate({where:scope,_avg:{apiLatency:true}}),
      prisma.wallet.aggregate({where:walletScope,_sum:{balance:true,openingBalance:true},_count:{_all:true}}),
      operator?transactionRows(actor,{riskFlag:{is:{status:"PENDING"}}},newest,0,5):[],
      operator?prisma.transaction.count({where:{riskFlag:{is:{status:"PENDING"}}}}):0,
      operator?prisma.transaction.count({where:{status:"COMPLETED",riskFlag:{is:{status:"SAFE"}}}}):0,
      operator?prisma.transaction.count({where:{status:"FLAGGED",riskFlag:{is:{status:"SAFE"}}}}):0,
      operator?prisma.transaction.count({where:{riskFlag:{is:{status:"FRAUD"}}}}):0,
      operator?prisma.account.groupBy({by:["role"],_count:{_all:true}}):[],
    ]);
    const merge=<T extends {id:string}>(a:T[],b:T[])=>Array.from(new Map([...a,...b].map(x=>[x.id,x])).values());
    const counts={COMPLETED:0,OTP_REQUIRED:0,FLAGGED:0,FAILED:0};
    for(const g of groups)counts[g.status]=g._count._all;
    const accounts={CUSTOMER:0,OPERATOR:0};for(const g of accountGroups)accounts[g.role]=g._count._all;
    const total=Object.values(counts).reduce((a,b)=>a+b,0);
    return NextResponse.json({success:true,account:actor,
      wallets:merge(baseWallets,selectedWallets).map(walletView),recipients:merge(baseDirectory,selectedDirectory),
      transactions:recent,extraTransactions:extras,pendingReviews,reviewCounts:{PENDING:pendingCount,SAFE:releasedCount,LEGACY:legacyCount,FRAUD:fraudCount},accountCounts:accounts,
      metrics:{totalTransactions:total,successRate:total?Number((counts.COMPLETED/total*100).toFixed(1)):0,flaggedVolume:flagged._sum.amount?.toFixed(2)??"0.00",
        averageApiLatency:Math.round(latency._avg.apiLatency??0),approved:counts.COMPLETED,blocked:counts.FLAGGED,pending:counts.OTP_REQUIRED,failed:counts.FAILED,
        totalWalletBalance:walletTotals._sum.balance?.toFixed(2)??"0.00",issuedDemoFunds:walletTotals._sum.openingBalance?.toFixed(2)??"0.00",walletCount:walletTotals._count._all},
      chartData:[{name:"Approved",value:counts.COMPLETED},{name:"Flagged",value:counts.FLAGGED},{name:"Pending OTP",value:counts.OTP_REQUIRED},{name:"Failed",value:counts.FAILED}],
    },{headers:{"Cache-Control":"no-store"}});
  }catch(error){return authError(error)}
}
