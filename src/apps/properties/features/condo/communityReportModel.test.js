import {describe,expect,it} from "vitest";
import {buildCommunityReport,trend} from "./communityReportModel";

const NOW=new Date("2026-08-26T12:00:00");

describe("community reports",()=>{
  it("aggregates source modules without duplicating operational records",()=>{
    const report=buildCommunityReport({community:{id:"c1"},units:[{status:"rented"},{status:"available"}],charges:[{amount:1000,status:"paid",createdAt:"2026-08-10",paidAt:"2026-08-11"}],services:[{amount:500,status:"disputed"}],bills:[{periodEnd:"2026-08-20",amount:500}],tickets:[{status:"open",priority:"high",createdAt:"2026-08-25",updatedAt:"2026-08-25"}]},"month",NOW);
    expect(report.units).toMatchObject({total:2,occupied:1,occupancy:50});
    expect(report.finance).toMatchObject({billed:1000,collected:1000,collectionRate:100});
    expect(report.utilities).toMatchObject({amount:500,disputed:1,bills:1,periodAmount:500});
    expect(report.maintenance).toMatchObject({active:1,urgent:1});
  });
  it("filters activity by selected period",()=>expect(buildCommunityReport({announcements:[{publishedAt:"2026-08-01",readCount:9},{publishedAt:"2026-08-26",readCount:3}]},"day",NOW).community.reads).toBe(3));
  it("ends the period today instead of a fixed demo date",()=>{
    const today=new Date().toISOString().slice(0,10);
    expect(buildCommunityReport({charges:[{amount:500,status:"pending",createdAt:today}]},"month").finance.billed).toBe(500);
    expect(buildCommunityReport({charges:[{amount:500,status:"pending",createdAt:"2020-01-10"}]},"month").finance.billed).toBe(0);
  });
  it("calculates period comparison",()=>expect(trend(120,100)).toBe(20));
});
