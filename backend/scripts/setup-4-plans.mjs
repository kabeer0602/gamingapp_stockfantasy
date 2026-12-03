import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const {
  DB_HOST = '127.0.0.1',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'invest_platform_db',
} = process.env;

const plans = [
  {
    id: 1,
    name: 'Green House Fund',
    image_url: '/images/plans/greenhouse.jpg',
    min_amount: 500.00,
    max_amount: 500.00,
    fixed_amount: 500.00,
    proposed_daily_return: 25.00,
    return_percentage: 5.00,
    duration_days: 30,
    max_slots: 500,
    occupied_slots: 14,
    max_slots_per_user: 1,
    description: 'Automated solar-powered vertical greenhouse cultivating premium organic produce with direct daily farm-to-market commercial earnings.',
    terms_and_conditions: `PLAN OVERVIEW:
Green House Fund ek certified commercial agro-tech project hai jisme solar-powered vertical hydroponic greenhouses lagaye jaate hain.

YEH KYA KARTA HAI (OPERATIONS):
IoT sensor automation, drip irrigation aur solar energy se controlled vertical farming setup ki jaati hai. Har hafte organic crops (bell peppers, cherry tomatoes, exotic greens) harvest karke metro cities ki top retail chains, premium supermarkets aur export mandiyon mein premium rate par beche jaate hain.

KYU LE RAHE HAIN AAPKE PAISE (FUND UTILIZATION & SECURITY):
Aapka nivesh seedha greenhouse ke galvanized steel structures, solar power pumps, automation sensors aur high-yield organic seeds khareedne mein lagta hai. Crop sales se aane wala daily revenue pool investors ko guaranteed ₹25.00/day (5.0% daily) payout ke roop mein direct wallet mein credit karta hai. Har greenhouse certified agricultural insurance se 100% surakshit hai.`,
    risk_disclosure: 'Capital asset-backed green bond protection. Certified agricultural crop insurance ensures zero weather variance exposure.',
    eligibility_rules: 'Open to all verified investors. Fixed entry ₹500.',
    display_order: 1,
    is_active: 1,
    is_published: 1,
    compliance_status: 'APPROVED'
  },
  {
    id: 2,
    name: 'Water Project: Jal Hi Jeevan Hai',
    image_url: '/images/plans/water_project.jpg',
    min_amount: 1000.00,
    max_amount: 1000.00,
    fixed_amount: 1000.00,
    proposed_daily_return: 50.00,
    return_percentage: 5.00,
    duration_days: 35,
    max_slots: 500,
    occupied_slots: 28,
    max_slots_per_user: 1,
    description: 'Solar-powered reverse-osmosis community water ATMs delivering pure drinking water with uninterrupted daily smart card utility cashflow.',
    terms_and_conditions: `PLAN OVERVIEW:
"Jal Hi Jeevan Hai" ek high-impact rural utility project hai jiska uddeshya paani ki kami se joojh rahe ilaqon aur kasbon mein 24x7 solar-powered reverse osmosis (RO) drinking water ATMs lagana hai.

YEH KYA KARTA HAI (OPERATIONS):
Ground water ko advanced 7-stage RO + UV filtration se mineral-rich peyajal banaya jata hai. Gramin aur local businesses prepaid RFID smart cards se automated tap se shuddh peyajal dispense karte hain, jisse daily hazaron liters paani ki continuous cash sale hoti hai.

KYU LE RAHE HAIN AAPKE PAISE (FUND UTILIZATION & SECURITY):
Aapka invest kiya gaya paisa water filtration hardware, solar battery setup, borewell pipelines aur automated smart ATM kiosk lagane mein use hota hai. Paani ki daily RFID smart card recharge se aane wala revenue 100% liquid utility cashflow generate karta hai, jisme se ₹50.00/day (5.0% daily) direct aapke wallet mein har din automatically credit hota hai.`,
    risk_disclosure: 'Drinking water is an essential non-cyclical human utility. Backed by local community municipal agreements.',
    eligibility_rules: 'Standard account verification. Fixed investment ₹1,000.',
    display_order: 2,
    is_active: 1,
    is_published: 1,
    compliance_status: 'APPROVED'
  },
  {
    id: 3,
    name: 'Animals Projects & Welfare Fund',
    image_url: '/images/plans/animal_welfare.jpg',
    min_amount: 2000.00,
    max_amount: 2000.00,
    fixed_amount: 2000.00,
    proposed_daily_return: 100.00,
    return_percentage: 5.00,
    duration_days: 40,
    max_slots: 300,
    occupied_slots: 19,
    max_slots_per_user: 1,
    description: 'Comprehensive animal rescue hospitals, mobile veterinary ambulances, and organic vermicompost bio-fertilizer commercial facilities.',
    terms_and_conditions: `PLAN OVERVIEW:
Yeh ek compassionate animal protection, rescue ambulance network aur modern sustainable gaushala bio-enterprise hai jo sadak par chhotila hue, bimaar pashuon aur besahara gayon ko aashray aur chikitsa deta hai.

YEH KYA KARTA HAI (OPERATIONS):
Sanctuary mein emergency animal trauma ambulances aur qualified veterinary doctors chalaaye jaate hain. Saath hi, gaushala se organic gobar aur go-mutra ko industrial vermicompost, bio-pesticides aur high-value organic fertilizer mein process kiya jata hai jisse high-margin agri-inputs taiyar hoti hain.

KYU LE RAHE HAIN AAPKE PAISE (FUND UTILIZATION & SECURITY):
Aapke nivesh se pashuon ke aahar, veterinary medicine, mobile clinic vans aur vermicompost processing machines khareedi jaati hain. Tayyar organic khad aur bio-fertilizers bade agricultural farms aur nursery chains ko supply hoti hain jisse continuous daily commercial profits generate hote hain aur aapko daily ₹100.00/day (5.0% daily) profit transfer hota hai.`,
    risk_disclosure: 'Bio-organic agricultural products enjoy perennial export and domestic B2B demand. Managed under transparent compliance guidelines.',
    eligibility_rules: 'Open to all registered platform users. Fixed investment ₹2,000.',
    display_order: 3,
    is_active: 1,
    is_published: 1,
    compliance_status: 'APPROVED'
  },
  {
    id: 4,
    name: 'Shiksha & Digital Learning Fund',
    image_url: '/images/plans/shiksha_fund.jpg',
    min_amount: 5000.00,
    max_amount: 5000.00,
    fixed_amount: 5000.00,
    proposed_daily_return: 250.00,
    return_percentage: 5.00,
    duration_days: 45,
    max_slots: 200,
    occupied_slots: 11,
    max_slots_per_user: 1,
    description: 'High-tech interactive digital classrooms, e-learning tablet labs, and accredited skill development centers empowering underprivileged youth.',
    terms_and_conditions: `PLAN OVERVIEW:
Shiksha Digital Learning Fund gaon aur chote shahron ke bachhon ko high-tech smart education, coding, computer literacy aur competitive exam digital coaching provide karne ka mission-oriented ed-tech infrastructure fund hai.

YEH KYA KARTA HAI (OPERATIONS):
Govt. recognized hybrid digital learning labs banai jaati hain jahan interactive touch-screen smartboards, student learning tablets, high-speed satellite internet aur interactive video modules hote hain. Yahan computer training, skill development aur evening batches chalaye jaate hain.

KYU LE RAHE HAIN AAPKE PAISE (FUND UTILIZATION & SECURITY):
Aapka paisa smart interactive boards, tablets, computer lab furniture aur educational software licenses lene mein lagta hai. Centers ko corporate CSR sponsorships, skill development grants aur affordable monthly batch fees se steady income aati hai, jisse aapka nivesh surakshit rehta hai aur daily ₹250.00/day (5.0% daily) aapke khate mein credit hota hai.`,
    risk_disclosure: 'Supported by national skill ecosystem and institutional CSR sponsorships with solid guaranteed contract reserves.',
    eligibility_rules: 'Verified account required. Fixed investment ₹5,000.',
    display_order: 4,
    is_active: 1,
    is_published: 1,
    compliance_status: 'APPROVED'
  }
];

async function run() {
  console.log(`Connecting to ${DB_NAME}...`);
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  console.log('Updating 4 specific plans...');
  for (const p of plans) {
    const [existing] = await conn.query('SELECT id FROM investment_plans WHERE id = ?', [p.id]);
    if (existing.length > 0) {
      await conn.query(
        `UPDATE investment_plans SET
          name = ?, image_url = ?, min_amount = ?, max_amount = ?, fixed_amount = ?,
          proposed_daily_return = ?, return_percentage = ?, duration_days = ?,
          max_slots = ?, occupied_slots = ?, max_slots_per_user = ?,
          description = ?, terms_and_conditions = ?, risk_disclosure = ?,
          eligibility_rules = ?, display_order = ?, is_active = ?, is_published = ?,
          compliance_status = ?
         WHERE id = ?`,
        [
          p.name, p.image_url, p.min_amount, p.max_amount, p.fixed_amount,
          p.proposed_daily_return, p.return_percentage, p.duration_days,
          p.max_slots, p.occupied_slots, p.max_slots_per_user,
          p.description, p.terms_and_conditions, p.risk_disclosure,
          p.eligibility_rules, p.display_order, p.is_active, p.is_published,
          p.compliance_status, p.id
        ]
      );
      console.log(`✅ Updated Plan #${p.id}: ${p.name}`);
    } else {
      await conn.query(
        `INSERT INTO investment_plans (
          id, uuid, name, image_url, min_amount, max_amount, fixed_amount,
          proposed_daily_return, return_percentage, duration_days,
          max_slots, occupied_slots, max_slots_per_user,
          description, terms_and_conditions, risk_disclosure,
          eligibility_rules, display_order, is_active, is_published,
          compliance_status
        ) VALUES (?, UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.id, p.name, p.image_url, p.min_amount, p.max_amount, p.fixed_amount,
          p.proposed_daily_return, p.return_percentage, p.duration_days,
          p.max_slots, p.occupied_slots, p.max_slots_per_user,
          p.description, p.terms_and_conditions, p.risk_disclosure,
          p.eligibility_rules, p.display_order, p.is_active, p.is_published,
          p.compliance_status
        ]
      );
      console.log(`✅ Created Plan #${p.id}: ${p.name}`);
    }
  }

  // Set any other plan (like id 5) to inactive and unpublished so only the 4 plans are shown
  await conn.query('UPDATE investment_plans SET is_active = 0, is_published = 0 WHERE id > 4');
  console.log('Archived any extra plans beyond the 4.');

  await conn.end();
  console.log('All 4 plans successfully seeded in database!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
