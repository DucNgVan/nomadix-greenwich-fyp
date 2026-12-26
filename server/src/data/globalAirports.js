/**
 * Comprehensive Global International Airports Directory (185+ major IATA hubs across all 6 continents).
 * Used for offline-first worldwide flight search, regional browsing, and merging with live Duffel Places API.
 */

const AIRPORT_REGIONS = [
  { id: 'ALL', label: 'All Global' },
  { id: 'VIETNAM', label: 'Vietnam' },
  { id: 'ASIA', label: 'Asia' },
  { id: 'EUROPE', label: 'Europe' },
  { id: 'AMERICAS', label: 'Americas' },
  { id: 'MIDDLE_EAST_AFRICA', label: 'Middle East & Africa' },
  { id: 'OCEANIA', label: 'Oceania' },
];

// Compact tuple format: [code, city, country, airportName, region, aliases[]]
const RAW_AIRPORTS = [
  // ── VIETNAM (15) ────────────────────────────────────────────────────────────
  ['SGN', 'Ho Chi Minh City', 'Vietnam', 'Tan Son Nhat International Airport', 'VIETNAM', ['sai gon', 'saigon', 'ho chi minh', 'tp hcm', 'tphcm', 'tan son nhat']],
  ['HAN', 'Hanoi', 'Vietnam', 'Noi Bai International Airport', 'VIETNAM', ['ha noi', 'noi bai']],
  ['DAD', 'Da Nang', 'Vietnam', 'Da Nang International Airport', 'VIETNAM', ['da nang', 'danang']],
  ['PQC', 'Phu Quoc', 'Vietnam', 'Phu Quoc International Airport', 'VIETNAM', ['phu quoc']],
  ['CXR', 'Nha Trang', 'Vietnam', 'Cam Ranh International Airport', 'VIETNAM', ['nha trang', 'cam ranh', 'khanh hoa']],
  ['DLI', 'Da Lat', 'Vietnam', 'Lien Khuong International Airport', 'VIETNAM', ['da lat', 'lien khuong', 'lam dong']],
  ['HUI', 'Hue', 'Vietnam', 'Phu Bai International Airport', 'VIETNAM', ['hue', 'phu bai']],
  ['HPH', 'Hai Phong', 'Vietnam', 'Cat Bi International Airport', 'VIETNAM', ['hai phong', 'cat bi']],
  ['UIH', 'Quy Nhon', 'Vietnam', 'Phu Cat Airport', 'VIETNAM', ['quy nhon', 'phu cat', 'binh dinh']],
  ['VII', 'Vinh', 'Vietnam', 'Vinh International Airport', 'VIETNAM', ['vinh', 'nghe an']],
  ['VCA', 'Can Tho', 'Vietnam', 'Can Tho International Airport', 'VIETNAM', ['can tho']],
  ['VCL', 'Quang Nam', 'Vietnam', 'Chu Lai Airport', 'VIETNAM', ['chu lai', 'hoi an', 'tam ky']],
  ['VDO', 'Ha Long', 'Vietnam', 'Van Don International Airport', 'VIETNAM', ['van don', 'quang ninh', 'ha long']],
  ['VCS', 'Con Dao', 'Vietnam', 'Con Dao Airport', 'VIETNAM', ['con dao', 'ba ria']],
  ['BMV', 'Buon Ma Thuot', 'Vietnam', 'Buon Ma Thuot Airport', 'VIETNAM', ['buon ma thuot', 'dak lak']],

  // ── ASIA (52) ───────────────────────────────────────────────────────────────
  ['SIN', 'Singapore', 'Singapore', 'Changi International Airport', 'ASIA', ['singapore', 'changi']],
  ['BKK', 'Bangkok', 'Thailand', 'Suvarnabhumi Airport', 'ASIA', ['bangkok', 'thai lan', 'thailand', 'suvarnabhumi']],
  ['DMK', 'Bangkok', 'Thailand', 'Don Mueang International Airport', 'ASIA', ['don mueang', 'bangkok']],
  ['HKT', 'Phuket', 'Thailand', 'Phuket International Airport', 'ASIA', ['phuket', 'thailand']],
  ['CNX', 'Chiang Mai', 'Thailand', 'Chiang Mai International Airport', 'ASIA', ['chiang mai', 'thailand']],
  ['KUL', 'Kuala Lumpur', 'Malaysia', 'Kuala Lumpur International Airport', 'ASIA', ['kuala lumpur', 'klia', 'malaysia']],
  ['PEN', 'Penang', 'Malaysia', 'Penang International Airport', 'ASIA', ['penang', 'malaysia']],
  ['BKI', 'Kota Kinabalu', 'Malaysia', 'Kota Kinabalu International Airport', 'ASIA', ['kota kinabalu', 'sabah']],
  ['DPS', 'Denpasar (Bali)', 'Indonesia', 'Ngurah Rai International Airport', 'ASIA', ['bali', 'denpasar', 'indonesia']],
  ['CGK', 'Jakarta', 'Indonesia', 'Soekarno-Hatta International Airport', 'ASIA', ['jakarta', 'soekarno', 'indonesia']],
  ['SUB', 'Surabaya', 'Indonesia', 'Juanda International Airport', 'ASIA', ['surabaya', 'indonesia']],
  ['MNL', 'Manila', 'Philippines', 'Ninoy Aquino International Airport', 'ASIA', ['manila', 'philippines']],
  ['CEB', 'Cebu', 'Philippines', 'Mactan-Cebu International Airport', 'ASIA', ['cebu', 'philippines']],
  ['PNH', 'Phnom Penh', 'Cambodia', 'Phnom Penh International Airport', 'ASIA', ['phnom penh', 'campuchia', 'cambodia']],
  ['SAI', 'Siem Reap', 'Cambodia', 'Siem Reap-Angkor International Airport', 'ASIA', ['siem reap', 'angkor', 'cambodia']],
  ['VTE', 'Vientiane', 'Laos', 'Wattay International Airport', 'ASIA', ['vientiane', 'vieng chan', 'lao', 'laos']],
  ['LPQ', 'Luang Prabang', 'Laos', 'Luang Prabang International Airport', 'ASIA', ['luang prabang', 'laos']],
  ['RGN', 'Yangon', 'Myanmar', 'Yangon International Airport', 'ASIA', ['yangon', 'myanmar']],
  ['BWN', 'Bandar Seri Begawan', 'Brunei', 'Brunei International Airport', 'ASIA', ['brunei']],
  ['NRT', 'Tokyo', 'Japan', 'Narita International Airport', 'ASIA', ['tokyo', 'narita', 'nhat ban', 'japan']],
  ['HND', 'Tokyo', 'Japan', 'Tokyo Haneda Airport', 'ASIA', ['tokyo', 'haneda', 'japan']],
  ['KIX', 'Osaka', 'Japan', 'Kansai International Airport', 'ASIA', ['osaka', 'kansai', 'kyoto', 'japan']],
  ['NGO', 'Nagoya', 'Japan', 'Chubu Centrair International Airport', 'ASIA', ['nagoya', 'japan']],
  ['FUK', 'Fukuoka', 'Japan', 'Fukuoka Airport', 'ASIA', ['fukuoka', 'japan']],
  ['CTS', 'Sapporo', 'Japan', 'New Chitose Airport', 'ASIA', ['sapporo', 'hokkaido', 'japan']],
  ['OKA', 'Okinawa', 'Japan', 'Naha Airport', 'ASIA', ['okinawa', 'naha', 'japan']],
  ['ICN', 'Seoul', 'South Korea', 'Incheon International Airport', 'ASIA', ['seoul', 'incheon', 'han quoc', 'korea']],
  ['GMP', 'Seoul', 'South Korea', 'Gimpo International Airport', 'ASIA', ['gimpo', 'seoul', 'korea']],
  ['PUS', 'Busan', 'South Korea', 'Gimhae International Airport', 'ASIA', ['busan', 'gimhae', 'korea']],
  ['CJU', 'Jeju', 'South Korea', 'Jeju International Airport', 'ASIA', ['jeju', 'korea']],
  ['TPE', 'Taipei', 'Taiwan', 'Taiwan Taoyuan International Airport', 'ASIA', ['taipei', 'dai bac', 'dai loan', 'taiwan']],
  ['KHH', 'Kaohsiung', 'Taiwan', 'Kaohsiung International Airport', 'ASIA', ['kaohsiung', 'cao hung', 'taiwan']],
  ['RMQ', 'Taichung', 'Taiwan', 'Taichung International Airport', 'ASIA', ['taichung', 'dai trung', 'taiwan']],
  ['HKG', 'Hong Kong', 'Hong Kong', 'Hong Kong International Airport', 'ASIA', ['hong kong', 'hong kong']],
  ['MFM', 'Macau', 'Macau', 'Macau International Airport', 'ASIA', ['macau', 'ma cao']],
  ['PEK', 'Beijing', 'China', 'Beijing Capital International Airport', 'ASIA', ['beijing', 'bac kinh', 'trung quoc', 'china']],
  ['PKX', 'Beijing', 'China', 'Beijing Daxing International Airport', 'ASIA', ['daxing', 'beijing', 'china']],
  ['PVG', 'Shanghai', 'China', 'Shanghai Pudong International Airport', 'ASIA', ['shanghai', 'thuong hai', 'pudong', 'china']],
  ['SHA', 'Shanghai', 'China', 'Shanghai Hongqiao International Airport', 'ASIA', ['hongqiao', 'shanghai', 'china']],
  ['CAN', 'Guangzhou', 'China', 'Guangzhou Baiyun International Airport', 'ASIA', ['guangzhou', 'quang chau', 'china']],
  ['SZX', 'Shenzhen', 'China', 'Shenzhen Baoan International Airport', 'ASIA', ['shenzhen', 'tham quyen', 'china']],
  ['TFU', 'Chengdu', 'China', 'Chengdu Tianfu International Airport', 'ASIA', ['chengdu', 'thanh do', 'china']],
  ['HGH', 'Hangzhou', 'China', 'Hangzhou Xiaoshan International Airport', 'ASIA', ['hangzhou', 'hang chau', 'china']],
  ['DEL', 'New Delhi', 'India', 'Indira Gandhi International Airport', 'ASIA', ['delhi', 'new delhi', 'an do', 'india']],
  ['BOM', 'Mumbai', 'India', 'Chhatrapati Shivaji Maharaj International Airport', 'ASIA', ['mumbai', 'bombay', 'india']],
  ['BLR', 'Bengaluru', 'India', 'Kempegowda International Airport', 'ASIA', ['bengaluru', 'bangalore', 'india']],
  ['MAA', 'Chennai', 'India', 'Chennai International Airport', 'ASIA', ['chennai', 'india']],
  ['CCU', 'Kolkata', 'India', 'Netaji Subhas Chandra Bose International Airport', 'ASIA', ['kolkata', 'india']],
  ['CMB', 'Colombo', 'Sri Lanka', 'Bandaranaike International Airport', 'ASIA', ['colombo', 'sri lanka']],
  ['MLE', 'Male', 'Maldives', 'Velana International Airport', 'ASIA', ['male', 'maldives']],
  ['KTM', 'Kathmandu', 'Nepal', 'Tribhuvan International Airport', 'ASIA', ['kathmandu', 'nepal']],
  ['ALA', 'Almaty', 'Kazakhstan', 'Almaty International Airport', 'ASIA', ['almaty', 'kazakhstan']],

  // ── EUROPE (46) ─────────────────────────────────────────────────────────────
  ['LHR', 'London', 'United Kingdom', 'London Heathrow Airport', 'EUROPE', ['london', 'luan don', 'heathrow', 'uk', 'anh']],
  ['LGW', 'London', 'United Kingdom', 'London Gatwick Airport', 'EUROPE', ['gatwick', 'london', 'uk']],
  ['MAN', 'Manchester', 'United Kingdom', 'Manchester Airport', 'EUROPE', ['manchester', 'uk']],
  ['EDI', 'Edinburgh', 'United Kingdom', 'Edinburgh Airport', 'EUROPE', ['edinburgh', 'scotland', 'uk']],
  ['CDG', 'Paris', 'France', 'Charles de Gaulle Airport', 'EUROPE', ['paris', 'phap', 'france', 'charles de gaulle']],
  ['ORY', 'Paris', 'France', 'Paris Orly Airport', 'EUROPE', ['orly', 'paris', 'france']],
  ['NCE', 'Nice', 'France', 'Nice Cote d Azur Airport', 'EUROPE', ['nice', 'france']],
  ['LYS', 'Lyon', 'France', 'Lyon-Saint Exupery Airport', 'EUROPE', ['lyon', 'france']],
  ['FRA', 'Frankfurt', 'Germany', 'Frankfurt Airport', 'EUROPE', ['frankfurt', 'duc', 'germany']],
  ['MUC', 'Munich', 'Germany', 'Munich Airport', 'EUROPE', ['munich', 'munchen', 'germany']],
  ['BER', 'Berlin', 'Germany', 'Berlin Brandenburg Airport', 'EUROPE', ['berlin', 'germany']],
  ['HAM', 'Hamburg', 'Germany', 'Hamburg Airport', 'EUROPE', ['hamburg', 'germany']],
  ['DUS', 'Dusseldorf', 'Germany', 'Dusseldorf Airport', 'EUROPE', ['dusseldorf', 'germany']],
  ['AMS', 'Amsterdam', 'Netherlands', 'Amsterdam Airport Schiphol', 'EUROPE', ['amsterdam', 'schiphol', 'ha lan', 'netherlands']],
  ['BRU', 'Brussels', 'Belgium', 'Brussels Airport', 'EUROPE', ['brussels', 'bi', 'belgium']],
  ['ZRH', 'Zurich', 'Switzerland', 'Zurich Airport', 'EUROPE', ['zurich', 'thuy si', 'switzerland']],
  ['GVA', 'Geneva', 'Switzerland', 'Geneva Airport', 'EUROPE', ['geneva', 'thuy si', 'switzerland']],
  ['VIE', 'Vienna', 'Austria', 'Vienna International Airport', 'EUROPE', ['vienna', 'ao', 'austria']],
  ['FCO', 'Rome', 'Italy', 'Leonardo da Vinci-Fiumicino Airport', 'EUROPE', ['rome', 'roma', 'y', 'italy', 'fiumicino']],
  ['MXP', 'Milan', 'Italy', 'Milan Malpensa Airport', 'EUROPE', ['milan', 'malpensa', 'italy']],
  ['VCE', 'Venice', 'Italy', 'Venice Marco Polo Airport', 'EUROPE', ['venice', 'italy']],
  ['NAP', 'Naples', 'Italy', 'Naples International Airport', 'EUROPE', ['naples', 'italy']],
  ['MAD', 'Madrid', 'Spain', 'Adolfo Suarez Madrid-Barajas Airport', 'EUROPE', ['madrid', 'tay ban nha', 'spain']],
  ['BCN', 'Barcelona', 'Spain', 'Josep Tarradellas Barcelona-El Prat Airport', 'EUROPE', ['barcelona', 'spain']],
  ['PMI', 'Palma de Mallorca', 'Spain', 'Palma de Mallorca Airport', 'EUROPE', ['mallorca', 'spain']],
  ['LIS', 'Lisbon', 'Portugal', 'Humberto Delgado Airport', 'EUROPE', ['lisbon', 'bo dao nha', 'portugal']],
  ['OPO', 'Porto', 'Portugal', 'Francisco Sa Carneiro Airport', 'EUROPE', ['porto', 'portugal']],
  ['DUB', 'Dublin', 'Ireland', 'Dublin Airport', 'EUROPE', ['dublin', 'ireland']],
  ['CPH', 'Copenhagen', 'Denmark', 'Copenhagen Airport', 'EUROPE', ['copenhagen', 'dan mach', 'denmark']],
  ['ARN', 'Stockholm', 'Sweden', 'Stockholm Arlanda Airport', 'EUROPE', ['stockholm', 'thuy dien', 'sweden']],
  ['OSL', 'Oslo', 'Norway', 'Oslo Gardermoen Airport', 'EUROPE', ['oslo', 'na uy', 'norway']],
  ['HEL', 'Helsinki', 'Finland', 'Helsinki-Vantaa Airport', 'EUROPE', ['helsinki', 'phan lan', 'finland']],
  ['KEF', 'Reykjavik', 'Iceland', 'Keflavik International Airport', 'EUROPE', ['reykjavik', 'iceland', 'keflavik']],
  ['PRG', 'Prague', 'Czech Republic', 'Vaclav Havel Airport Prague', 'EUROPE', ['prague', 'praha', 'sec', 'czech']],
  ['WAW', 'Warsaw', 'Poland', 'Warsaw Chopin Airport', 'EUROPE', ['warsaw', 'ba lan', 'poland']],
  ['BUD', 'Budapest', 'Hungary', 'Budapest Ferenc Liszt International Airport', 'EUROPE', ['budapest', 'hungary']],
  ['ATH', 'Athens', 'Greece', 'Athens International Airport', 'EUROPE', ['athens', 'hy lap', 'greece']],
  ['JTR', 'Santorini', 'Greece', 'Santorini National Airport', 'EUROPE', ['santorini', 'greece']],
  ['IST', 'Istanbul', 'Turkey', 'Istanbul Airport', 'EUROPE', ['istanbul', 'tho nhi ky', 'turkey']],
  ['SAW', 'Istanbul', 'Turkey', 'Sabiha Gokcen International Airport', 'EUROPE', ['sabiha', 'istanbul', 'turkey']],
  ['AYT', 'Antalya', 'Turkey', 'Antalya Airport', 'EUROPE', ['antalya', 'turkey']],
  ['OTP', 'Bucharest', 'Romania', 'Henri Coanda International Airport', 'EUROPE', ['bucharest', 'romania']],
  ['SOF', 'Sofia', 'Bulgaria', 'Sofia Airport', 'EUROPE', ['sofia', 'bulgaria']],
  ['ZAG', 'Zagreb', 'Croatia', 'Zagreb Airport', 'EUROPE', ['zagreb', 'croatia']],
  ['DBV', 'Dubrovnik', 'Croatia', 'Dubrovnik Airport', 'EUROPE', ['dubrovnik', 'croatia']],
  ['SVO', 'Moscow', 'Russia', 'Sheremetyevo International Airport', 'EUROPE', ['moscow', 'nga', 'russia']],

  // ── AMERICAS (42) ───────────────────────────────────────────────────────────
  ['JFK', 'New York', 'United States', 'John F. Kennedy International Airport', 'AMERICAS', ['new york', 'nyc', 'my', 'hoa ky', 'usa']],
  ['EWR', 'New York / Newark', 'United States', 'Newark Liberty International Airport', 'AMERICAS', ['newark', 'new york', 'usa']],
  ['LGA', 'New York', 'United States', 'LaGuardia Airport', 'AMERICAS', ['laguardia', 'new york', 'usa']],
  ['LAX', 'Los Angeles', 'United States', 'Los Angeles International Airport', 'AMERICAS', ['los angeles', 'california', 'usa', 'my']],
  ['SFO', 'San Francisco', 'United States', 'San Francisco International Airport', 'AMERICAS', ['san francisco', 'silicon valley', 'usa']],
  ['SJC', 'San Jose', 'United States', 'San Jose Mineta International Airport', 'AMERICAS', ['san jose', 'california', 'usa']],
  ['ORD', 'Chicago', 'United States', 'O Hare International Airport', 'AMERICAS', ['chicago', 'ohare', 'usa']],
  ['ATL', 'Atlanta', 'United States', 'Hartsfield-Jackson Atlanta International Airport', 'AMERICAS', ['atlanta', 'usa']],
  ['DFW', 'Dallas', 'United States', 'Dallas Fort Worth International Airport', 'AMERICAS', ['dallas', 'texas', 'usa']],
  ['IAH', 'Houston', 'United States', 'George Bush Intercontinental Airport', 'AMERICAS', ['houston', 'texas', 'usa']],
  ['MIA', 'Miami', 'United States', 'Miami International Airport', 'AMERICAS', ['miami', 'florida', 'usa']],
  ['MCO', 'Orlando', 'United States', 'Orlando International Airport', 'AMERICAS', ['orlando', 'florida', 'usa']],
  ['SEA', 'Seattle', 'United States', 'Seattle-Tacoma International Airport', 'AMERICAS', ['seattle', 'washington', 'usa']],
  ['BOS', 'Boston', 'United States', 'Boston Logan International Airport', 'AMERICAS', ['boston', 'usa']],
  ['IAD', 'Washington D.C.', 'United States', 'Washington Dulles International Airport', 'AMERICAS', ['washington', 'dulles', 'dc', 'usa']],
  ['DEN', 'Denver', 'United States', 'Denver International Airport', 'AMERICAS', ['denver', 'colorado', 'usa']],
  ['LAS', 'Las Vegas', 'United States', 'Harry Reid International Airport', 'AMERICAS', ['las vegas', 'nevada', 'usa']],
  ['PHX', 'Phoenix', 'United States', 'Phoenix Sky Harbor International Airport', 'AMERICAS', ['phoenix', 'arizona', 'usa']],
  ['PHL', 'Philadelphia', 'United States', 'Philadelphia International Airport', 'AMERICAS', ['philadelphia', 'usa']],
  ['DTW', 'Detroit', 'United States', 'Detroit Metropolitan Airport', 'AMERICAS', ['detroit', 'usa']],
  ['MSP', 'Minneapolis', 'United States', 'Minneapolis-Saint Paul International Airport', 'AMERICAS', ['minneapolis', 'usa']],
  ['HNL', 'Honolulu', 'United States', 'Daniel K. Inouye International Airport', 'AMERICAS', ['honolulu', 'hawaii', 'usa']],
  ['YYZ', 'Toronto', 'Canada', 'Toronto Pearson International Airport', 'AMERICAS', ['toronto', 'pearson', 'canada']],
  ['YVR', 'Vancouver', 'Canada', 'Vancouver International Airport', 'AMERICAS', ['vancouver', 'canada']],
  ['YUL', 'Montreal', 'Canada', 'Montreal-Pierre Elliott Trudeau International Airport', 'AMERICAS', ['montreal', 'canada']],
  ['YYC', 'Calgary', 'Canada', 'Calgary International Airport', 'AMERICAS', ['calgary', 'canada']],
  ['YOW', 'Ottawa', 'Canada', 'Ottawa Macdonald-Cartier International Airport', 'AMERICAS', ['ottawa', 'canada']],
  ['MEX', 'Mexico City', 'Mexico', 'Benito Juarez International Airport', 'AMERICAS', ['mexico city', 'mexico']],
  ['CUN', 'Cancun', 'Mexico', 'Cancun International Airport', 'AMERICAS', ['cancun', 'mexico']],
  ['GDL', 'Guadalajara', 'Mexico', 'Guadalajara International Airport', 'AMERICAS', ['guadalajara', 'mexico']],
  ['PTY', 'Panama City', 'Panama', 'Tocumen International Airport', 'AMERICAS', ['panama']],
  ['SJO', 'San Jose', 'Costa Rica', 'Juan Santamaria International Airport', 'AMERICAS', ['costa rica', 'san jose']],
  ['GRU', 'Sao Paulo', 'Brazil', 'Sao Paulo-Guarulhos International Airport', 'AMERICAS', ['sao paulo', 'guarulhos', 'brazil']],
  ['GIG', 'Rio de Janeiro', 'Brazil', 'Rio de Janeiro-Galeao International Airport', 'AMERICAS', ['rio de janeiro', 'brazil']],
  ['EZE', 'Buenos Aires', 'Argentina', 'Ministro Pistarini International Airport', 'AMERICAS', ['buenos aires', 'argentina']],
  ['SCL', 'Santiago', 'Chile', 'Arturo Merino Benitez International Airport', 'AMERICAS', ['santiago', 'chile']],
  ['BOG', 'Bogota', 'Colombia', 'El Dorado International Airport', 'AMERICAS', ['bogota', 'colombia']],
  ['LIM', 'Lima', 'Peru', 'Jorge Chavez International Airport', 'AMERICAS', ['lima', 'peru']],
  ['CUZ', 'Cusco', 'Peru', 'Alejandro Velasco Astete International Airport', 'AMERICAS', ['cusco', 'machu picchu', 'peru']],
  ['UIO', 'Quito', 'Ecuador', 'Mariscal Sucre International Airport', 'AMERICAS', ['quito', 'ecuador']],
  ['PUJ', 'Punta Cana', 'Dominican Republic', 'Punta Cana International Airport', 'AMERICAS', ['punta cana', 'dominican']],
  ['HAV', 'Havana', 'Cuba', 'Jose Marti International Airport', 'AMERICAS', ['havana', 'cuba']],

  // ── MIDDLE EAST & AFRICA (20) ───────────────────────────────────────────────
  ['DXB', 'Dubai', 'United Arab Emirates', 'Dubai International Airport', 'MIDDLE_EAST_AFRICA', ['dubai', 'uae', 'emirates']],
  ['AUH', 'Abu Dhabi', 'United Arab Emirates', 'Zayed International Airport', 'MIDDLE_EAST_AFRICA', ['abu dhabi', 'uae', 'etihad']],
  ['DOH', 'Doha', 'Qatar', 'Hamad International Airport', 'MIDDLE_EAST_AFRICA', ['doha', 'qatar', 'hamad']],
  ['RUH', 'Riyadh', 'Saudi Arabia', 'King Khalid International Airport', 'MIDDLE_EAST_AFRICA', ['riyadh', 'saudi arabia']],
  ['JED', 'Jeddah', 'Saudi Arabia', 'King Abdulaziz International Airport', 'MIDDLE_EAST_AFRICA', ['jeddah', 'saudi arabia']],
  ['MCT', 'Muscat', 'Oman', 'Muscat International Airport', 'MIDDLE_EAST_AFRICA', ['muscat', 'oman']],
  ['BAH', 'Manama', 'Bahrain', 'Bahrain International Airport', 'MIDDLE_EAST_AFRICA', ['bahrain', 'manama']],
  ['KWI', 'Kuwait City', 'Kuwait', 'Kuwait International Airport', 'MIDDLE_EAST_AFRICA', ['kuwait']],
  ['AMM', 'Amman', 'Jordan', 'Queen Alia International Airport', 'MIDDLE_EAST_AFRICA', ['amman', 'jordan']],
  ['TLV', 'Tel Aviv', 'Israel', 'Ben Gurion Airport', 'MIDDLE_EAST_AFRICA', ['tel aviv', 'israel']],
  ['CAI', 'Cairo', 'Egypt', 'Cairo International Airport', 'MIDDLE_EAST_AFRICA', ['cairo', 'ai cap', 'egypt']],
  ['CMN', 'Casablanca', 'Morocco', 'Mohammed V International Airport', 'MIDDLE_EAST_AFRICA', ['casablanca', 'morocco']],
  ['RAK', 'Marrakech', 'Morocco', 'Marrakech Menara Airport', 'MIDDLE_EAST_AFRICA', ['marrakech', 'morocco']],
  ['JNB', 'Johannesburg', 'South Africa', 'O. R. Tambo International Airport', 'MIDDLE_EAST_AFRICA', ['johannesburg', 'nam phi', 'south africa']],
  ['CPT', 'Cape Town', 'South Africa', 'Cape Town International Airport', 'MIDDLE_EAST_AFRICA', ['cape town', 'south africa']],
  ['NBO', 'Nairobi', 'Kenya', 'Jomo Kenyatta International Airport', 'MIDDLE_EAST_AFRICA', ['nairobi', 'kenya']],
  ['ADD', 'Addis Ababa', 'Ethiopia', 'Addis Ababa Bole International Airport', 'MIDDLE_EAST_AFRICA', ['addis ababa', 'ethiopia']],
  ['LOS', 'Lagos', 'Nigeria', 'Murtala Muhammed International Airport', 'MIDDLE_EAST_AFRICA', ['lagos', 'nigeria']],
  ['ACC', 'Accra', 'Ghana', 'Kotoka International Airport', 'MIDDLE_EAST_AFRICA', ['accra', 'ghana']],
  ['MRU', 'Port Louis', 'Mauritius', 'Sir Seewoosagur Ramgoolam International Airport', 'MIDDLE_EAST_AFRICA', ['mauritius']],

  // ── OCEANIA (11) ────────────────────────────────────────────────────────────
  ['SYD', 'Sydney', 'Australia', 'Sydney Kingsford Smith Airport', 'OCEANIA', ['sydney', 'uc', 'australia']],
  ['MEL', 'Melbourne', 'Australia', 'Melbourne Tullamarine Airport', 'OCEANIA', ['melbourne', 'uc', 'australia']],
  ['BNE', 'Brisbane', 'Australia', 'Brisbane Airport', 'OCEANIA', ['brisbane', 'australia']],
  ['PER', 'Perth', 'Australia', 'Perth Airport', 'OCEANIA', ['perth', 'australia']],
  ['ADL', 'Adelaide', 'Australia', 'Adelaide Airport', 'OCEANIA', ['adelaide', 'australia']],
  ['OOL', 'Gold Coast', 'Australia', 'Gold Coast Airport', 'OCEANIA', ['gold coast', 'australia']],
  ['CNS', 'Cairns', 'Australia', 'Cairns Airport', 'OCEANIA', ['cairns', 'australia']],
  ['AKL', 'Auckland', 'New Zealand', 'Auckland Airport', 'OCEANIA', ['auckland', 'new zealand']],
  ['WLG', 'Wellington', 'New Zealand', 'Wellington International Airport', 'OCEANIA', ['wellington', 'new zealand']],
  ['CHC', 'Christchurch', 'New Zealand', 'Christchurch International Airport', 'OCEANIA', ['christchurch', 'new zealand']],
  ['NAN', 'Nadi', 'Fiji', 'Nadi International Airport', 'OCEANIA', ['nadi', 'fiji']],
];

const GLOBAL_AIRPORTS = RAW_AIRPORTS.map(([code, city, country, name, region, aliases]) => ({
  code,
  city,
  country,
  name,
  region,
  aliases: Array.from(new Set([...(aliases || []), code.toLowerCase()])),
}));

// Balanced default showcase mixing top Vietnam & Worldwide International Hubs
const DEFAULT_GLOBAL_HUB_CODES = [
  'SGN', 'HAN', 'DAD', 'SIN', 'BKK', 'NRT', 'ICN', 'TPE',
  'DXB', 'DOH', 'LHR', 'CDG', 'FRA', 'AMS', 'JFK', 'LAX', 'SYD', 'AKL',
];

// Complete IANA timezone mapping for all global airports & regional hubs
const AIRPORT_TIMEZONES = {
  // Vietnam
  SGN: 'Asia/Ho_Chi_Minh', HAN: 'Asia/Ho_Chi_Minh', DAD: 'Asia/Ho_Chi_Minh', PQC: 'Asia/Ho_Chi_Minh',
  CXR: 'Asia/Ho_Chi_Minh', DLI: 'Asia/Ho_Chi_Minh', HUI: 'Asia/Ho_Chi_Minh', HPH: 'Asia/Ho_Chi_Minh',
  UIH: 'Asia/Ho_Chi_Minh', VII: 'Asia/Ho_Chi_Minh', VCA: 'Asia/Ho_Chi_Minh', VCL: 'Asia/Ho_Chi_Minh',
  VDO: 'Asia/Ho_Chi_Minh', VCS: 'Asia/Ho_Chi_Minh', BMV: 'Asia/Ho_Chi_Minh',
  // Asia
  SIN: 'Asia/Singapore', BKK: 'Asia/Bangkok', DMK: 'Asia/Bangkok', HKT: 'Asia/Bangkok', CNX: 'Asia/Bangkok',
  KUL: 'Asia/Kuala_Lumpur', PEN: 'Asia/Kuala_Lumpur', BKI: 'Asia/Kuala_Lumpur',
  DPS: 'Asia/Makassar', CGK: 'Asia/Jakarta', SUB: 'Asia/Jakarta',
  MNL: 'Asia/Manila', CEB: 'Asia/Manila',
  PNH: 'Asia/Phnom_Penh', SAI: 'Asia/Phnom_Penh',
  VTE: 'Asia/Vientiane', LPQ: 'Asia/Vientiane',
  RGN: 'Asia/Yangon', BWN: 'Asia/Brunei',
  NRT: 'Asia/Tokyo', HND: 'Asia/Tokyo', KIX: 'Asia/Tokyo', NGO: 'Asia/Tokyo', FUK: 'Asia/Tokyo', CTS: 'Asia/Tokyo', OKA: 'Asia/Tokyo',
  ICN: 'Asia/Seoul', GMP: 'Asia/Seoul', PUS: 'Asia/Seoul', CJU: 'Asia/Seoul',
  TPE: 'Asia/Taipei', KHH: 'Asia/Taipei', RMQ: 'Asia/Taipei',
  HKG: 'Asia/Hong_Kong', MFM: 'Asia/Macau',
  PEK: 'Asia/Shanghai', PKX: 'Asia/Shanghai', PVG: 'Asia/Shanghai', SHA: 'Asia/Shanghai',
  CAN: 'Asia/Shanghai', SZX: 'Asia/Shanghai', TFU: 'Asia/Shanghai', HGH: 'Asia/Shanghai',
  DEL: 'Asia/Kolkata', BOM: 'Asia/Kolkata', BLR: 'Asia/Kolkata', MAA: 'Asia/Kolkata', CCU: 'Asia/Kolkata',
  CMB: 'Asia/Colombo', MLE: 'Indian/Maldives', KTM: 'Asia/Kathmandu', ALA: 'Asia/Almaty',
  // Europe
  LHR: 'Europe/London', LGW: 'Europe/London', MAN: 'Europe/London', EDI: 'Europe/London',
  CDG: 'Europe/Paris', ORY: 'Europe/Paris', NCE: 'Europe/Paris', LYS: 'Europe/Paris',
  FRA: 'Europe/Berlin', MUC: 'Europe/Berlin', BER: 'Europe/Berlin', HAM: 'Europe/Berlin', DUS: 'Europe/Berlin',
  AMS: 'Europe/Amsterdam', BRU: 'Europe/Brussels',
  ZRH: 'Europe/Zurich', GVA: 'Europe/Zurich', VIE: 'Europe/Vienna',
  FCO: 'Europe/Rome', MXP: 'Europe/Rome', VCE: 'Europe/Rome', NAP: 'Europe/Rome',
  MAD: 'Europe/Madrid', BCN: 'Europe/Madrid', PMI: 'Europe/Madrid',
  LIS: 'Europe/Lisbon', OPO: 'Europe/Lisbon', DUB: 'Europe/Dublin',
  CPH: 'Europe/Copenhagen', ARN: 'Europe/Stockholm', OSL: 'Europe/Oslo', HEL: 'Europe/Helsinki',
  KEF: 'Atlantic/Reykjavik', PRG: 'Europe/Prague', WAW: 'Europe/Warsaw', BUD: 'Europe/Budapest',
  ATH: 'Europe/Athens', JTR: 'Europe/Athens',
  IST: 'Europe/Istanbul', SAW: 'Europe/Istanbul', AYT: 'Europe/Istanbul',
  OTP: 'Europe/Bucharest', SOF: 'Europe/Sofia', ZAG: 'Europe/Zagreb', DBV: 'Europe/Zagreb',
  SVO: 'Europe/Moscow',
  // Americas
  JFK: 'America/New_York', EWR: 'America/New_York', LGA: 'America/New_York',
  MIA: 'America/New_York', MCO: 'America/New_York', BOS: 'America/New_York',
  IAD: 'America/New_York', ATL: 'America/New_York', PHL: 'America/New_York', DTW: 'America/New_York',
  ORD: 'America/Chicago', DFW: 'America/Chicago', IAH: 'America/Chicago', MSP: 'America/Chicago',
  DEN: 'America/Denver', PHX: 'America/Phoenix',
  LAX: 'America/Los_Angeles', SFO: 'America/Los_Angeles', SJC: 'America/Los_Angeles',
  SEA: 'America/Los_Angeles', LAS: 'America/Los_Angeles', HNL: 'Pacific/Honolulu',
  YYZ: 'America/Toronto', YUL: 'America/Toronto', YOW: 'America/Toronto',
  YVR: 'America/Vancouver', YYC: 'America/Edmonton',
  MEX: 'America/Mexico_City', GDL: 'America/Mexico_City', CUN: 'America/Cancun', MID: 'America/Merida',
  PTY: 'America/Panama', SJO: 'America/Costa_Rica',
  GRU: 'America/Sao_Paulo', GIG: 'America/Sao_Paulo', EZE: 'America/Argentina/Buenos_Aires',
  SCL: 'America/Santiago', BOG: 'America/Bogota', LIM: 'America/Lima', CUZ: 'America/Lima',
  UIO: 'America/Guayaquil', PUJ: 'America/Santo_Domingo', HAV: 'America/Havana',
  // Middle East & Africa
  DXB: 'Asia/Dubai', AUH: 'Asia/Dubai', DOH: 'Asia/Qatar',
  RUH: 'Asia/Riyadh', JED: 'Asia/Riyadh', MCT: 'Asia/Muscat', BAH: 'Asia/Bahrain', KWI: 'Asia/Kuwait',
  AMM: 'Asia/Amman', TLV: 'Asia/Jerusalem', CAI: 'Africa/Cairo',
  CMN: 'Africa/Casablanca', RAK: 'Africa/Casablanca',
  JNB: 'Africa/Johannesburg', CPT: 'Africa/Johannesburg', NBO: 'Africa/Nairobi',
  ADD: 'Africa/Addis_Ababa', LOS: 'Africa/Lagos', ACC: 'Africa/Accra', MRU: 'Indian/Mauritius',
  // Oceania
  SYD: 'Australia/Sydney', MEL: 'Australia/Melbourne', BNE: 'Australia/Brisbane',
  OOL: 'Australia/Brisbane', CNS: 'Australia/Brisbane',
  PER: 'Australia/Perth', ADL: 'Australia/Adelaide',
  AKL: 'Pacific/Auckland', WLG: 'Pacific/Auckland', CHC: 'Pacific/Auckland', NAN: 'Pacific/Fiji',
};

const CITY_TIMEZONES = {
  'yucatan': 'America/Merida',
  'merida': 'America/Merida',
  'da nang': 'Asia/Ho_Chi_Minh',
  'danang': 'Asia/Ho_Chi_Minh',
  'hanoi': 'Asia/Ho_Chi_Minh',
  'ha noi': 'Asia/Ho_Chi_Minh',
  'ho chi minh city': 'Asia/Ho_Chi_Minh',
  'saigon': 'Asia/Ho_Chi_Minh',
  'vientiane': 'Asia/Vientiane',
  'london': 'Europe/London',
  'paris': 'Europe/Paris',
  'seoul': 'Asia/Seoul',
  'tokyo': 'Asia/Tokyo',
  'bangkok': 'Asia/Bangkok',
  'singapore': 'Asia/Singapore',
};

function getAirportTimezone(codeOrCity = '') {
  const raw = String(codeOrCity || '').trim();
  if (!raw) return null;
  const iataMatch = raw.toUpperCase().match(/\b([A-Z]{3})\b/);
  if (iataMatch && AIRPORT_TIMEZONES[iataMatch[1]]) {
    return AIRPORT_TIMEZONES[iataMatch[1]];
  }
  const norm = normalizeAirportText(raw);
  if (CITY_TIMEZONES[norm]) return CITY_TIMEZONES[norm];
  const matchedAirport = GLOBAL_AIRPORTS.find((a) => {
    const cityNorm = normalizeAirportText(a.city);
    return cityNorm === norm || norm.includes(cityNorm);
  });
  if (matchedAirport && AIRPORT_TIMEZONES[matchedAirport.code]) {
    return AIRPORT_TIMEZONES[matchedAirport.code];
  }
  return null;
}

function getTimezoneParts(date, timeZone) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const map = {};
  for (const part of fmt.formatToParts(date)) {
    map[part.type] = part.value;
  }
  return map;
}

function formatAirportLocalTime(rawTimestamp, codeOrCity = '') {
  if (!rawTimestamp) return null;
  const str = String(rawTimestamp).trim();
  // Preserve bare clock strings HH:mm
  if (/^\d{1,2}:\d{2}$/.test(str)) {
    const [h, m] = str.split(':').map(Number);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  // Preserve explicit non-UTC numeric offsets (+07:00, -05:00)
  if (/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?[+-]\d{2}:?\d{2}$/.test(str)) {
    const m = str.match(/T(\d{2}):(\d{2})/);
    return m ? `${m[1]}:${m[2]}` : null;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const tz = getAirportTimezone(codeOrCity);
    if (tz) {
      const p = getTimezoneParts(parsed, tz);
      return `${p.hour}:${p.minute}`;
    }
  }
  const isoWall = str.match(/T(\d{2}):(\d{2})/);
  return isoWall ? `${isoWall[1]}:${isoWall[2]}` : null;
}

function getAirportLocalDate(rawTimestamp, codeOrCity = '') {
  if (!rawTimestamp) return null;
  const str = String(rawTimestamp).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*[+-]\d{2}:?\d{2}$/.test(str)) {
    return str.slice(0, 10);
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const tz = getAirportTimezone(codeOrCity);
    if (tz) {
      const p = getTimezoneParts(parsed, tz);
      return `${p.year}-${p.month}-${p.day}`;
    }
    return parsed.toISOString().slice(0, 10);
  }
  return str.slice(0, 10);
}

function formatIsoInAirportTimezone(rawTimestamp, codeOrCity = '') {
  if (!rawTimestamp) return rawTimestamp;
  const str = String(rawTimestamp).trim();
  if (/T\d{2}:\d{2}(:\d{2}(\.\d+)?)?[+-]\d{2}:?\d{2}$/.test(str)) {
    return str;
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return str;
  const tz = getAirportTimezone(codeOrCity);
  if (!tz) return parsed.toISOString();
  const p = getTimezoneParts(parsed, tz);
  const localAsUtcMs = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second)
  );
  const offsetMins = Math.round((localAsUtcMs - parsed.getTime()) / 60000);
  const sign = offsetMins >= 0 ? '+' : '-';
  const absMins = Math.abs(offsetMins);
  const offH = String(Math.floor(absMins / 60)).padStart(2, '0');
  const offM = String(absMins % 60).padStart(2, '0');
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${sign}${offH}:${offM}`;
}

function normalizeAirportText(str = '') {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function searchGlobalAirports(query = '', { region = 'ALL', limit = 20 } = {}) {
  const cleanRegion = String(region || 'ALL').toUpperCase();
  const pool =
    cleanRegion !== 'ALL'
      ? GLOBAL_AIRPORTS.filter((a) => a.region === cleanRegion)
      : GLOBAL_AIRPORTS;

  const qNorm = normalizeAirportText(query);
  if (!qNorm) {
    if (cleanRegion === 'ALL') {
      const byCode = new Map(GLOBAL_AIRPORTS.map((a) => [a.code, a]));
      return DEFAULT_GLOBAL_HUB_CODES.map((c) => byCode.get(c))
        .filter(Boolean)
        .slice(0, limit);
    }
    return pool.slice(0, limit);
  }

  return pool
    .map((airport) => {
      const codeNorm = airport.code.toLowerCase();
      const cityNorm = normalizeAirportText(airport.city);
      const countryNorm = normalizeAirportText(airport.country);
      const nameNorm = normalizeAirportText(airport.name);
      const aliasNorms = (airport.aliases || []).map(normalizeAirportText);

      let score = 0;
      if (codeNorm === qNorm) score += 100;
      else if (codeNorm.startsWith(qNorm)) score += 60;
      else if (codeNorm.includes(qNorm)) score += 25;

      if (cityNorm === qNorm) score += 90;
      else if (cityNorm.startsWith(qNorm)) score += 50;
      else if (cityNorm.includes(qNorm)) score += 25;

      if (aliasNorms.some((al) => al === qNorm)) score += 85;
      else if (aliasNorms.some((al) => al.startsWith(qNorm))) score += 40;
      else if (aliasNorms.some((al) => al.includes(qNorm))) score += 20;

      if (countryNorm === qNorm) score += 45;
      else if (countryNorm.includes(qNorm)) score += 20;

      if (nameNorm.includes(qNorm)) score += 15;

      return { airport, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.airport);
}

const AIRPORT_COORDS = {
  // Vietnam
  SGN: [10.8188, 106.6519], HAN: [21.2187, 105.8056], DAD: [16.0439, 108.1994], PQC: [10.1717, 103.9911],
  CXR: [11.9982, 109.2194], DLI: [11.7506, 108.3736], HUI: [16.4015, 107.7026], HPH: [20.8194, 106.7248],
  UIH: [13.955, 109.0422], VII: [18.7376, 105.6708], VCA: [10.0851, 105.7119], VCL: [15.406, 108.7055],
  VDO: [21.1178, 107.4142], VCS: [8.7318, 106.6289], BMV: [12.6683, 108.1203],
  // Asia
  SIN: [1.3644, 103.9915], BKK: [13.69, 100.7501], DMK: [13.9126, 100.6068], HKT: [8.1132, 98.3169],
  CNX: [18.7668, 98.9626], KUL: [2.7456, 101.7099], PEN: [5.2971, 100.2768], BKI: [5.9372, 116.0512],
  DPS: [-8.7482, 115.1675], CGK: [-6.1256, 106.6559], SUB: [-7.3798, 112.7868], MNL: [14.5086, 121.0194],
  CEB: [10.3075, 123.9794], PNH: [11.5466, 104.8441], SAI: [13.4107, 103.8128], VTE: [17.9883, 102.5633],
  LPQ: [19.8973, 102.161], RGN: [16.9073, 96.1332], BWN: [4.9442, 114.9283], NRT: [35.772, 140.3929],
  HND: [35.5494, 139.7798], KIX: [34.4347, 135.2441], NGO: [34.8584, 136.8054], FUK: [33.5859, 130.451],
  CTS: [42.7752, 141.6923], OKA: [26.1958, 127.6459], ICN: [37.4602, 126.4407], GMP: [37.5583, 126.7906],
  PUS: [35.1795, 128.9382], CJU: [33.5113, 126.493], TPE: [25.0777, 121.2328], KHH: [22.5771, 120.3497],
  RMQ: [24.2647, 120.6206], HKG: [22.308, 113.9185], MFM: [22.1496, 113.5916], PEK: [40.0799, 116.6031],
  PKX: [39.5098, 116.4105], PVG: [31.1443, 121.8083], SHA: [31.1979, 121.3363], CAN: [23.3924, 113.2988],
  SZX: [22.6393, 113.8107], TFU: [30.3125, 104.441], HGH: [30.2295, 120.4344], DEL: [28.5562, 77.1],
  BOM: [19.0896, 72.8656], BLR: [13.1986, 77.7066], MAA: [12.9941, 80.1709], CCU: [22.6547, 88.4467],
  CMB: [7.1808, 79.8841], MLE: [4.1918, 73.5291], KTM: [27.6966, 85.3591], ALA: [43.3521, 77.0405],
  // Europe
  LHR: [51.47, -0.4543], LGW: [51.1537, -0.1821], MAN: [53.3537, -2.275], EDI: [55.9508, -3.3615],
  CDG: [49.0097, 2.5479], ORY: [48.7262, 2.3652], NCE: [43.6584, 7.2159], LYS: [45.7256, 5.0811],
  FRA: [50.0379, 8.5622], MUC: [48.3537, 11.775], BER: [52.3667, 13.5033], HAM: [53.6304, 9.9882],
  DUS: [51.2895, 6.7668], AMS: [52.3105, 4.7683], BRU: [50.901, 4.4844], ZRH: [47.4582, 8.5555],
  GVA: [46.2381, 6.1089], VIE: [48.1103, 16.5697], FCO: [41.8003, 12.2389], MXP: [45.6301, 8.7231],
  VCE: [45.5053, 12.3519], NAP: [40.886, 14.2908], MAD: [40.4983, -3.5676], BCN: [41.2974, 2.0833],
  PMI: [39.5517, 2.7388], LIS: [38.7742, -9.1342], OPO: [41.2481, -8.6814], DUB: [53.4264, -6.2499],
  CPH: [55.618, 12.6508], ARN: [59.6498, 17.9238], OSL: [60.1976, 11.1004], HEL: [60.3172, 24.9633],
  KEF: [63.985, -22.6056], PRG: [50.1008, 14.26], WAW: [52.1672, 20.9679], BUD: [47.4369, 19.2556],
  ATH: [37.9364, 23.9445], JTR: [36.3992, 25.4793], IST: [41.2753, 28.7519], SAW: [40.8986, 29.3092],
  AYT: [36.8987, 30.8005], OTP: [44.5711, 26.085], SOF: [42.6967, 23.4114], ZAG: [45.7429, 16.0688],
  DBV: [42.5614, 18.2682], SVO: [55.9726, 37.4146],
  // Americas
  JFK: [40.6413, -73.7781], EWR: [40.6895, -74.1745], LGA: [40.7769, -73.874], LAX: [33.9416, -118.4085],
  SFO: [37.6213, -122.379], SJC: [37.3639, -121.9289], ORD: [41.9742, -87.9073], ATL: [33.6407, -84.4277],
  DFW: [32.8998, -97.0403], IAH: [29.9902, -95.3368], MIA: [25.7959, -80.287], MCO: [28.4312, -81.3081],
  SEA: [47.4502, -122.3088], BOS: [42.3656, -71.0096], IAD: [38.9531, -77.4565], DEN: [39.8561, -104.6737],
  LAS: [36.084, -115.1537], PHX: [33.4373, -112.0078], PHL: [39.8744, -75.2424], DTW: [42.2162, -83.3554],
  MSP: [44.8848, -93.2223], HNL: [21.3245, -157.9251], YYZ: [43.6777, -79.6248], YVR: [49.1967, -123.1815],
  YUL: [45.4706, -73.7408], YYC: [51.1215, -114.0076], YOW: [45.3225, -75.6692], MEX: [19.4363, -99.0721],
  CUN: [21.0365, -86.8771], MID: [20.937, -89.6577], GDL: [20.5218, -103.3112], PTY: [9.0714, -79.3835],
  SJO: [9.9939, -84.2088], GRU: [-23.4356, -46.4731], GIG: [-22.8099, -43.2505], EZE: [-34.8222, -58.5358],
  SCL: [-33.393, -70.7858], BOG: [4.7016, -74.1469], LIM: [-12.0219, -77.1143], CUZ: [-13.5357, -71.9388],
  UIO: [-0.1292, -78.3575], PUJ: [18.5674, -68.3634], HAV: [22.9892, -82.4091],
  // Middle East & Africa
  DXB: [25.2532, 55.3657], AUH: [24.433, 54.6511], DOH: [25.2731, 51.6081], RUH: [24.9576, 46.6988],
  JED: [21.6796, 39.1565], MCT: [23.5933, 58.2844], BAH: [26.2708, 50.6336], KWI: [29.2266, 47.9689],
  AMM: [31.7226, 35.9932], TLV: [32.0055, 34.8854], CAI: [30.1219, 31.4056], CMN: [33.3675, -7.5899],
  RAK: [31.6069, -8.0363], JNB: [-26.1367, 28.2411], CPT: [-33.9715, 18.6021], NBO: [-1.3192, 36.9278],
  ADD: [8.9779, 38.7993], LOS: [6.5774, 3.3212], ACC: [5.6052, -0.1668], MRU: [-20.4302, 57.6836],
  // Oceania
  SYD: [-33.9399, 151.1753], MEL: [-37.669, 144.841], BNE: [-27.3942, 153.1218], PER: [-31.9385, 115.9672],
  ADL: [-34.9461, 138.5311], OOL: [-28.1644, 153.5047], CNS: [-16.8858, 145.7553], AKL: [-37.0082, 174.785],
  WLG: [-41.3272, 174.805], CHC: [-43.4894, 172.5322], NAN: [-17.7554, 177.4434],
};

function getAirportByIata(code = '') {
  const upper = String(code || '').trim().toUpperCase();
  if (!upper) return null;
  const entry = GLOBAL_AIRPORTS.find((a) => a.code === upper) || null;
  const coords = AIRPORT_COORDS[upper] || null;
  if (!entry && !coords) return null;
  return {
    code: upper,
    city: entry?.city || upper,
    country: entry?.country || '',
    name: entry?.name || `${upper} International Airport`,
    region: entry?.region || 'GLOBAL',
    lat: coords ? coords[0] : null,
    lng: coords ? coords[1] : null,
    timezone: getAirportTimezone(upper),
  };
}

module.exports = {
  AIRPORT_REGIONS,
  GLOBAL_AIRPORTS,
  DEFAULT_GLOBAL_HUB_CODES,
  AIRPORT_TIMEZONES,
  AIRPORT_COORDS,
  getAirportByIata,
  searchGlobalAirports,
  normalizeAirportText,
  getAirportTimezone,
  formatAirportLocalTime,
  getAirportLocalDate,
  formatIsoInAirportTimezone,
};
