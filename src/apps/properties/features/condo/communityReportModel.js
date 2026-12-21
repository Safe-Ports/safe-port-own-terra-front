const PERIOD_DAYS={day:1,week:7,month:31,year:366};

// El periodo termina hoy al final del día (antes estaba fijo en una fecha demo).
const endOfDay=now=>{const end=new Date(now);end.setHours(23,59,59,999);return end};
const inPeriod=(value,period,now)=>{
  if(!value)return false;
  const anchor=endOfDay(now);
  const date=new Date(value.length===10?`${value}T12:00:00`:value);
  const start=new Date(anchor);start.setDate(start.getDate()-PERIOD_DAYS[period]+1);start.setHours(0,0,0,0);
  return date>=start&&date<=anchor;
};

export const REPORT_PERIOD_LABEL={day:"Hoy",week:"Últimos 7 días",month:"Este mes",year:"Este año"};

export function buildCommunityReport({community,units=[],charges=[],announcements=[],reservations=[],votes=[],services=[],bills=[],tickets=[],people=[],relations=[]},period="month",now=new Date()){
  const propertyUnits=units.filter(item=>item.status!=="archived");
  const occupied=propertyUnits.filter(item=>item.status==="rented").length;
  const billed=charges.filter(item=>inPeriod(item.createdAt,period,now)).reduce((sum,item)=>sum+item.amount,0);
  const collected=charges.filter(item=>item.status==="paid"&&inPeriod(item.paidAt||item.createdAt,period,now)).reduce((sum,item)=>sum+item.amount,0);
  const overdue=charges.filter(item=>item.status==="overdue").reduce((sum,item)=>sum+item.amount,0);
  const periodAnnouncements=announcements.filter(item=>inPeriod(item.publishedAt,period,now));
  const periodReservations=reservations.filter(item=>inPeriod(item.date,period,now));
  const periodBills=bills.filter(item=>inPeriod(item.periodEnd||item.dueDate,period,now));
  const periodTickets=tickets.filter(item=>inPeriod(item.updatedAt||item.createdAt,period,now));
  const activeTickets=tickets.filter(item=>item.status!=="resolved");
  const resolvedTickets=tickets.filter(item=>item.status==="resolved"&&inPeriod(item.updatedAt,period,now));
  const serviceAmount=services.reduce((sum,item)=>sum+Number(item.amount||0),0);
  const evidencePending=services.filter(item=>item.status==="pending_evidence").length;
  const overdueServices=services.filter(item=>item.status==="overdue").length;
  const disputed=services.filter(item=>item.status==="disputed").length;
  const activePeople=new Set(relations.filter(item=>item.status!=="archived").map(item=>item.personId));
  return {
    communityId:community?.id,
    period,
    units:{total:propertyUnits.length,occupied,available:propertyUnits.filter(item=>item.status==="available").length,maintenance:propertyUnits.filter(item=>item.status==="maintenance").length,occupancy:propertyUnits.length?Math.round(occupied/propertyUnits.length*100):0},
    finance:{billed,collected,overdue,collectionRate:billed?Math.round(collected/billed*100):0},
    utilities:{count:services.length,amount:serviceAmount,evidencePending,overdue:overdueServices,disputed,bills:periodBills.length,periodAmount:periodBills.reduce((sum,item)=>sum+Number(item.amount||0),0),verified:services.filter(item=>item.status==="verified").length},
    maintenance:{active:activeTickets.length,resolved:resolvedTickets.length,urgent:activeTickets.filter(item=>["urgent","high"].includes(item.priority)).length,periodActivity:periodTickets.length},
    community:{people:activePeople.size||people.filter(item=>item.status!=="archived").length,announcements:periodAnnouncements.length,reads:periodAnnouncements.reduce((sum,item)=>sum+item.readCount,0),amenityReservations:periodReservations.length,openVotes:votes.filter(item=>item.status==="open").length},
  };
}

export function trend(current,previous){
  if(!previous)return current?100:0;
  return Math.round((current-previous)/previous*100);
}
