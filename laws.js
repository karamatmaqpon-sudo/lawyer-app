// Built-in index: headings only (no statute text). Add official text with "+ Add" in the Laws tab.
// Verify everything against official sources such as pakistancode.gov.pk.
const P="Pakistan Penal Code, 1860", C="Code of Criminal Procedure, 1898", V="Code of Civil Procedure, 1908";
const k="Constitution of Pakistan, 1973", Q="Qanun-e-Shahadat Order, 1984", L="Limitation Act, 1908";
export const LAWS=[
 {act:"Pakistan Legal Practitioners and Bar Councils Rules, 1976",sec:"All rules",title:"Rules for enrolment, conduct and discipline of advocates",text:"Add the official text of the rules you need with + Add."},
 {act:"Legal Practitioners and Bar Councils Act, 1973",sec:"All sections",title:"Parent Act of the 1976 Rules",text:"Add the official text with + Add."},
 ...[["34","Acts done by several persons in furtherance of common intention"],["109","Punishment of abetment"],["302","Punishment of qatl-i-amd"],["324","Attempt to commit qatl-i-amd"],["337-A","Shajjah"],["376","Punishment for rape"],["379","Punishment for theft"],["392","Punishment for robbery"],["406","Punishment for criminal breach of trust"],["420","Cheating and dishonestly inducing delivery of property"],["468","Forgery for purpose of cheating"],["471","Using as genuine a forged document"],["489-F","Dishonestly issuing a cheque"],["506","Punishment for criminal intimidation"]].map(([sec,title])=>({act:P,sec,title})),
 ...[["154","Information in cognizable cases (FIR)"],["173","Report of police officer (challan)"],["249-A","Power of Magistrate to acquit accused at any stage"],["265-K","Power of Court to acquit accused at any stage"],["439","High Court's powers of revision"],["497","When bail may be taken in non-bailable offence"],["498","Power to direct admission to bail (bail before arrest)"],["540","Power to summon material witness"],["561-A","Saving of inherent powers of High Court"]].map(([sec,title])=>({act:C,sec,title})),
 ...[["9","Courts to try all civil suits unless barred"],["12(2)","Challenge to judgment on ground of fraud, misrepresentation or want of jurisdiction"],["115","Revision"],["144","Restitution"],["151","Saving of inherent powers of Court"],["Order VII Rule 11","Rejection of plaint"],["Order IX Rule 13","Setting aside decree passed ex parte"],["Order XXI","Execution of decrees and orders"],["Order XXXIX Rules 1 and 2","Temporary injunctions"]].map(([sec,title])=>({act:V,sec,title})),
 {act:Q,sec:"Article 17",title:"Competence and number of witnesses"},
 {act:Q,sec:"Article 79",title:"Proof of execution of document required by law to be attested"},
 {act:L,sec:"3",title:"Dismissal of suit etc. instituted after period of limitation"},
 {act:L,sec:"5",title:"Extension of prescribed period in certain cases"},
 {act:k,sec:"Article 4",title:"Right of individuals to be dealt with in accordance with law"},
 {act:k,sec:"Article 10-A",title:"Right to fair trial"},
 {act:k,sec:"Article 199",title:"Jurisdiction of High Court (writ)"}
];
