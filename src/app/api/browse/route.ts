import { NextRequest, NextResponse } from "next/server";
import { authError, requireAccount } from "@/lib/auth";
import { browseRecords } from "@/lib/query-lists";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request:NextRequest){
  try{
    const account=await requireAccount(request);
    const result=await browseRecords(account,request.nextUrl.searchParams);
    return NextResponse.json({success:true,account,...result},{headers:{"Cache-Control":"no-store"}});
  }catch(error){return authError(error)}
}
