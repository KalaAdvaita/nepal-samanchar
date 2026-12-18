export interface DistrictInfo {
  id: string;
  nameNp: string;
  nameEn: string;
  provinceId: string;
  headquartersNp: string;
  municipalities: string[];
}

export interface ProvinceInfo {
  id: string;
  number: number;
  nameNp: string;
  nameEn: string;
  capitalNp: string;
  taglineNp: string;
  accentHex: string;
}

export const PROVINCES: ProvinceInfo[] = [
  {
    id: 'koshi',
    number: 1,
    nameNp: 'कोशी प्रदेश',
    nameEn: 'Koshi Province',
    capitalNp: 'विराटनगर',
    taglineNp: 'सगरमाथादेखि तराईका फाँटसम्मका ताजा प्रादेशिक समाचार',
    accentHex: '#1B4965',
  },
  {
    id: 'madhesh',
    number: 2,
    nameNp: 'मधेश प्रदेश',
    nameEn: 'Madhesh Province',
    capitalNp: 'जनकपुरधाम',
    taglineNp: 'मिथिला संस्कृति, कृषि अर्थतन्त्र र तराईका जनसरोकार',
    accentHex: '#9A3412',
  },
  {
    id: 'bagmati',
    number: 3,
    nameNp: 'बागमती प्रदेश',
    nameEn: 'Bagmati Province',
    capitalNp: 'हेटौँडा',
    taglineNp: 'संघीय राजधानी उपत्यका र हिमाली–पहाडी जिल्लाका खबर',
    accentHex: '#142D4E',
  },
  {
    id: 'gandaki',
    number: 4,
    nameNp: 'गण्डकी प्रदेश',
    nameEn: 'Gandaki Province',
    capitalNp: 'पोखरा',
    taglineNp: 'पर्यटन, जलविद्युत्, पूर्वाधार र गण्डकी क्षेत्रका गतिविधि',
    accentHex: '#14532D',
  },
  {
    id: 'lumbini',
    number: 5,
    nameNp: 'लुम्बिनी प्रदेश',
    nameEn: 'Lumbini Province',
    capitalNp: 'देउखुरी (दाङ)',
    taglineNp: 'बुटवल–भैरहवा औद्योगिक करिडोर र पश्चिम नेपालका समाचार',
    accentHex: '#78350F',
  },
  {
    id: 'karnali',
    number: 6,
    nameNp: 'कर्णाली प्रदेश',
    nameEn: 'Karnali Province',
    capitalNp: 'वीरेन्द्रनगर (सुर्खेत)',
    taglineNp: 'उच्च हिमाली कृषि, स्वास्थ्य, खेलकुद र विकास निर्माण',
    accentHex: '#4C1D95',
  },
  {
    id: 'sudurpashchim',
    number: 7,
    nameNp: 'सुदूरपश्चिम प्रदेश',
    nameEn: 'Sudurpashchim Province',
    capitalNp: 'गोदावरी (कैलाली)',
    taglineNp: 'सुदूरका पहाडदेखि तराईसम्मका जनजीविका र सुशासनका खबर',
    accentHex: '#1E3A8A',
  },
];

export const DISTRICTS: DistrictInfo[] = [
  // Koshi (14)
  { id: 'taplejung', nameNp: 'ताप्लेजुङ', nameEn: 'Taplejung', provinceId: 'koshi', headquartersNp: 'फुङलिङ', municipalities: ['फुङलिङ नगरपालिका', 'पाथीभरा याङवरक गाउँपालिका'] },
  { id: 'panchthar', nameNp: 'पाँचथर', nameEn: 'Panchthar', provinceId: 'koshi', headquartersNp: 'फिदिम', municipalities: ['फिदिम नगरपालिका', 'फालेलुङ गाउँपालिका'] },
  { id: 'ilam', nameNp: 'इलाम', nameEn: 'Ilam', provinceId: 'koshi', headquartersNp: 'इलाम', municipalities: ['इलाम नगरपालिका', 'सूर्योदय नगरपालिका', 'माई नगरपालिका'] },
  { id: 'jhapa', nameNp: 'झापा', nameEn: 'Jhapa', provinceId: 'koshi', headquartersNp: 'भद्रपुर', municipalities: ['भद्रपुर नगरपालिका', 'बिर्तामोड नगरपालिका', 'मेचीनगर नगरपालिका', 'दमक नगरपालिका'] },
  { id: 'sankhuwasabha', nameNp: 'संखुवासभा', nameEn: 'Sankhuwasabha', provinceId: 'koshi', headquartersNp: 'खाँदबारी', municipalities: ['खाँदबारी नगरपालिका', 'चैनपुर नगरपालिका'] },
  { id: 'terhathum', nameNp: 'तेह्रथुम', nameEn: 'Terhathum', provinceId: 'koshi', headquartersNp: 'म्याङलुङ', municipalities: ['म्याङलुङ नगरपालिका', 'लालीगुराँस नगरपालिका'] },
  { id: 'bhojpur', nameNp: 'भोजपुर', nameEn: 'Bhojpur', provinceId: 'koshi', headquartersNp: 'भोजपुर', municipalities: ['भोजपुर नगरपालिका', 'षडानन्द नगरपालिका'] },
  { id: 'dhankuta', nameNp: 'धनकुटा', nameEn: 'Dhankuta', provinceId: 'koshi', headquartersNp: 'धनकुटा', municipalities: ['धनकुटा नगरपालिका', 'साँगुरीगढी गाउँपालिका', 'पाख्रिबास नगरपालिका'] },
  { id: 'morang', nameNp: 'मोरङ', nameEn: 'Morang', provinceId: 'koshi', headquartersNp: 'विराटनगर', municipalities: ['विराटनगर महानगरपालिका', 'सुन्दरहरैँचा नगरपालिका', 'बेलबारी नगरपालिका'] },
  { id: 'sunsari', nameNp: 'सुनसरी', nameEn: 'Sunsari', provinceId: 'koshi', headquartersNp: 'इनरुवा', municipalities: ['धरान उपमहानगरपालिका', 'इटहरी उपमहानगरपालिका', 'इनरुवा नगरपालिका'] },
  { id: 'solukhumbu', nameNp: 'सोलुखुम्बु', nameEn: 'Solukhumbu', provinceId: 'koshi', headquartersNp: 'सल्लेरी', municipalities: ['सोलुदुधकुण्ड नगरपालिका', 'खुम्बु पासाङल्हामु गाउँपालिका'] },
  { id: 'khotang', nameNp: 'खोटाङ', nameEn: 'Khotang', provinceId: 'koshi', headquartersNp: 'दिक्तेल', municipalities: ['दिक्तेल रुपाकोट मझुवागढी नगरपालिका', 'हलेसी तुवाचुङ नगरपालिका'] },
  { id: 'okhaldhunga', nameNp: 'ओखलढुङ्गा', nameEn: 'Okhaldhunga', provinceId: 'koshi', headquartersNp: 'सिद्धिचरण', municipalities: ['सिद्धिचरण नगरपालिका', 'मानेभञ्ज्याङ गाउँपालिका'] },
  { id: 'udayapur', nameNp: 'उदयपुर', nameEn: 'Udayapur', provinceId: 'koshi', headquartersNp: 'गाईघाट', municipalities: ['त्रियुगा नगरपालिका', 'कटारी नगरपालिका'] },

  // Madhesh (8)
  { id: 'saptari', nameNp: 'सप्तरी', nameEn: 'Saptari', provinceId: 'madhesh', headquartersNp: 'राजविराज', municipalities: ['राजविराज नगरपालिका', 'कञ्चनरूप नगरपालिका'] },
  { id: 'siraha', nameNp: 'सिरहा', nameEn: 'Siraha', provinceId: 'madhesh', headquartersNp: 'सिरहा', municipalities: ['सिरहा नगरपालिका', 'लहान नगरपालिका'] },
  { id: 'dhanusha', nameNp: 'धनुषा', nameEn: 'Dhanusha', provinceId: 'madhesh', headquartersNp: 'जनकपुरधाम', municipalities: ['जनकपुरधाम उपमहानगरपालिका', 'धनुषाधाम नगरपालिका', 'मिथिला नगरपालिका'] },
  { id: 'mahottari', nameNp: 'महोत्तरी', nameEn: 'Mahottari', provinceId: 'madhesh', headquartersNp: 'जलेश्वर', municipalities: ['जलेश्वर नगरपालिका', 'बर्दिबास नगरपालिका'] },
  { id: 'sarlahi', nameNp: 'सर्लाही', nameEn: 'Sarlahi', provinceId: 'madhesh', headquartersNp: 'मलङ्गवा', municipalities: ['मलङ्गवा नगरपालिका', 'लालबन्दी नगरपालिका'] },
  { id: 'rautahat', nameNp: 'रौतहट', nameEn: 'Rautahat', provinceId: 'madhesh', headquartersNp: 'गौर', municipalities: ['गौर नगरपालिका', 'चन्द्रपुर नगरपालिका'] },
  { id: 'bara', nameNp: 'बारा', nameEn: 'Bara', provinceId: 'madhesh', headquartersNp: 'कलैया', municipalities: ['कलैया उपमहानगरपालिका', 'जितपुरसिमरा उपमहानगरपालिका'] },
  { id: 'parsa', nameNp: 'पर्सा', nameEn: 'Parsa', provinceId: 'madhesh', headquartersNp: 'वीरगञ्ज', municipalities: ['वीरगञ्ज महानगरपालिका', 'पोखरिया नगरपालिका'] },

  // Bagmati (13)
  { id: 'dolakha', nameNp: 'दोलखा', nameEn: 'Dolakha', provinceId: 'bagmati', headquartersNp: 'चरिकोट', municipalities: ['भीमेश्वर नगरपालिका', 'जिरी नगरपालिका'] },
  { id: 'ramechhap', nameNp: 'रामेछाप', nameEn: 'Ramechhap', provinceId: 'bagmati', headquartersNp: 'मन्थली', municipalities: ['मन्थली नगरपालिका', 'रामेछाप नगरपालिका'] },
  { id: 'sindhuli', nameNp: 'सिन्धुली', nameEn: 'Sindhuli', provinceId: 'bagmati', headquartersNp: 'सिन्धुलीमाढी', municipalities: ['कमलामाई नगरपालिका', 'दुधौली नगरपालिका'] },
  { id: 'kavrepalanchok', nameNp: 'काभ्रेपलाञ्चोक', nameEn: 'Kavrepalanchok', provinceId: 'bagmati', headquartersNp: 'धुलिखेल', municipalities: ['धुलिखेल नगरपालिका', 'बनेपा नगरपालिका', 'पनौती नगरपालिका'] },
  { id: 'sindhupalchok', nameNp: 'सिन्धुपाल्चोक', nameEn: 'Sindhupalchok', provinceId: 'bagmati', headquartersNp: 'चौतारा', municipalities: ['चौतारा साँगाचोकगढी नगरपालिका', 'मेलम्ची नगरपालिका'] },
  { id: 'rasuwa', nameNp: 'रसुवा', nameEn: 'Rasuwa', provinceId: 'bagmati', headquartersNp: 'धुन्चे', municipalities: ['गोसाइँकुण्ड गाउँपालिका', 'कालिका गाउँपालिका'] },
  { id: 'nuwakot', nameNp: 'नुवाकोट', nameEn: 'Nuwakot', provinceId: 'bagmati', headquartersNp: 'विदुर', municipalities: ['विदुर नगरपालिका', 'बेलकोटगढी नगरपालिका'] },
  { id: 'dhading', nameNp: 'धादिङ', nameEn: 'Dhading', provinceId: 'bagmati', headquartersNp: 'धादिङबेँसी', municipalities: ['नीलकण्ठ नगरपालिका', 'धुनीबेँसी नगरपालिका'] },
  { id: 'chitwan', nameNp: 'चितवन', nameEn: 'Chitwan', provinceId: 'bagmati', headquartersNp: 'भरतपुर', municipalities: ['भरतपुर महानगरपालिका', 'रत्ननगर नगरपालिका', 'खैरहनी नगरपालिका'] },
  { id: 'makwanpur', nameNp: 'मकवानपुर', nameEn: 'Makwanpur', provinceId: 'bagmati', headquartersNp: 'हेटौँडा', municipalities: ['हेटौँडा उपमहानगरपालिका', 'थाहा नगरपालिका', 'भीमफेदी गाउँपालिका'] },
  { id: 'bhaktapur', nameNp: 'भक्तपुर', nameEn: 'Bhaktapur', provinceId: 'bagmati', headquartersNp: 'भक्तपुर', municipalities: ['भक्तपुर नगरपालिका', 'मध्यपुर थिमी नगरपालिका', 'सूर्यविनायक नगरपालिका'] },
  { id: 'lalitpur', nameNp: 'ललितपुर', nameEn: 'Lalitpur', provinceId: 'bagmati', headquartersNp: 'पाटन', municipalities: ['ललितपुर महानगरपालिका', 'गोदावरी नगरपालिका', 'महालक्ष्मी नगरपालिका'] },
  { id: 'kathmandu', nameNp: 'काठमाडौँ', nameEn: 'Kathmandu', provinceId: 'bagmati', headquartersNp: 'काठमाडौँ', municipalities: ['काठमाडौँ महानगरपालिका', 'कीर्तिपुर नगरपालिका', 'बूढानीलकण्ठ नगरपालिका', 'टोखा नगरपालिका'] },

  // Gandaki (11)
  { id: 'gorkha', nameNp: 'गोरखा', nameEn: 'Gorkha', provinceId: 'gandaki', headquartersNp: 'गोरखा', municipalities: ['गोरखा नगरपालिका', 'पालुङटार नगरपालिका', 'गण्डकी गाउँपालिका'] },
  { id: 'lamjung', nameNp: 'लमजुङ', nameEn: 'Lamjung', provinceId: 'gandaki', headquartersNp: 'बेँसीसहर', municipalities: ['बेँसीसहर नगरपालिका', 'सुन्दरबजार नगरपालिका'] },
  { id: 'tanahun', nameNp: 'तनहुँ', nameEn: 'Tanahun', provinceId: 'gandaki', headquartersNp: 'दमौली', municipalities: ['व्यास नगरपालिका', 'घिरिङ गाउँपालिका', 'बन्दीपुर गाउँपालिका'] },
  { id: 'kaski', nameNp: 'कास्की', nameEn: 'Kaski', provinceId: 'gandaki', headquartersNp: 'पोखरा', municipalities: ['पोखरा महानगरपालिका', 'अन्नपूर्ण गाउँपालिका', 'माछापुच्छ्रे गाउँपालिका'] },
  { id: 'manang', nameNp: 'मनाङ', nameEn: 'Manang', provinceId: 'gandaki', headquartersNp: 'चामे', municipalities: ['चामे गाउँपालिका', 'नासों गाउँपालिका'] },
  { id: 'mustang', nameNp: 'मुस्ताङ', nameEn: 'Mustang', provinceId: 'gandaki', headquartersNp: 'जोमसोम', municipalities: ['घरपझोङ गाउँपालिका', 'लोमान्थाङ गाउँपालिका'] },
  { id: 'parbat', nameNp: 'पर्वत', nameEn: 'Parbat', provinceId: 'gandaki', headquartersNp: 'कुश्मा', municipalities: ['कुश्मा नगरपालिका', 'फलेवास नगरपालिका'] },
  { id: 'syangja', nameNp: 'स्याङ्जा', nameEn: 'Syangja', provinceId: 'gandaki', headquartersNp: 'पुतलीबजार', municipalities: ['पुतलीबजार नगरपालिका', 'वालिङ नगरपालिका'] },
  { id: 'myagdi', nameNp: 'म्याग्दी', nameEn: 'Myagdi', provinceId: 'gandaki', headquartersNp: 'बेनी', municipalities: ['बेनी नगरपालिका', 'अन्नपूर्ण गाउँपालिका'] },
  { id: 'baglung', nameNp: 'बागलुङ', nameEn: 'Baglung', provinceId: 'gandaki', headquartersNp: 'बागलुङ', municipalities: ['बागलुङ नगरपालिका', 'गलकोट नगरपालिका'] },
  { id: 'nawalpur', nameNp: 'नवलपरासी पूर्व', nameEn: 'Nawalparasi East', provinceId: 'gandaki', headquartersNp: 'कावासोती', municipalities: ['कावासोती नगरपालिका', 'गैँडाकोट नगरपालिका'] },

  // Lumbini (12)
  { id: 'gulmi', nameNp: 'गुल्मी', nameEn: 'Gulmi', provinceId: 'lumbini', headquartersNp: 'तम्घास', municipalities: ['रेसुङ्गा नगरपालिका', 'मुसिकोट नगरपालिका'] },
  { id: 'palpa', nameNp: 'पाल्पा', nameEn: 'Palpa', provinceId: 'lumbini', headquartersNp: 'तानसेन', municipalities: ['तानसेन नगरपालिका', 'रिब्दीकोट गाउँपालिका', 'रामपुर नगरपालिका'] },
  { id: 'arghakhanchi', nameNp: 'अर्घाखाँची', nameEn: 'Arghakhanchi', provinceId: 'lumbini', headquartersNp: 'सन्धिखर्क', municipalities: ['सन्धिखर्क नगरपालिका', 'शितगंगा नगरपालिका'] },
  { id: 'parasi', nameNp: 'नवलपरासी पश्चिम', nameEn: 'Nawalparasi West', provinceId: 'lumbini', headquartersNp: 'रामग्राम', municipalities: ['रामग्राम नगरपालिका', 'सुनवल नगरपालिका'] },
  { id: 'rupandehi', nameNp: 'रूपन्देही', nameEn: 'Rupandehi', provinceId: 'lumbini', headquartersNp: 'भैरहवा', municipalities: ['बुटवल उपमहानगरपालिका', 'सिद्धार्थनगर नगरपालिका', 'तिलोत्तमा नगरपालिका'] },
  { id: 'kapilvastu', nameNp: 'कपिलवस्तु', nameEn: 'Kapilvastu', provinceId: 'lumbini', headquartersNp: 'तौलिहवा', municipalities: ['कपिलवस्तु नगरपालिका', 'बाणगंगा नगरपालिका'] },
  { id: 'rukum_east', nameNp: 'पूर्वी रुकुम', nameEn: 'Rukum East', provinceId: 'lumbini', headquartersNp: 'रुकुमकोट', municipalities: ['सिस्ने गाउँपालिका', 'पुथा उत्तरगंगा गाउँपालिका'] },
  { id: 'rolpa', nameNp: 'रोल्पा', nameEn: 'Rolpa', provinceId: 'lumbini', headquartersNp: 'लिवाङ', municipalities: ['रोल्पा नगरपालिका', 'थबाङ गाउँपालिका'] },
  { id: 'pyuthan', nameNp: 'प्यूठान', nameEn: 'Pyuthan', provinceId: 'lumbini', headquartersNp: 'खलङ्गा', municipalities: ['प्यूठान नगरपालिका', 'स्वर्गद्वारी नगरपालिका'] },
  { id: 'dang', nameNp: 'दाङ', nameEn: 'Dang', provinceId: 'lumbini', headquartersNp: 'घोराही', municipalities: ['घोराही उपमहानगरपालिका', 'तुलसीपुर उपमहानगरपालिका', 'राप्ती गाउँपालिका'] },
  { id: 'banke', nameNp: 'बाँके', nameEn: 'Banke', provinceId: 'lumbini', headquartersNp: 'नेपालगञ्ज', municipalities: ['नेपालगञ्ज उपमहानगरपालिका', 'कोहलपुर नगरपालिका'] },
  { id: 'bardiya', nameNp: 'बर्दिया', nameEn: 'Bardiya', provinceId: 'lumbini', headquartersNp: 'गुलरिया', municipalities: ['गुलरिया नगरपालिका', 'ठाकुरबाबा नगरपालिका'] },

  // Karnali (10)
  { id: 'salyan', nameNp: 'सल्यान', nameEn: 'Salyan', provinceId: 'karnali', headquartersNp: 'खलङ्गा', municipalities: ['शारदा नगरपालिका', 'बागचौर नगरपालिका'] },
  { id: 'surkhet', nameNp: 'सुर्खेत', nameEn: 'Surkhet', provinceId: 'karnali', headquartersNp: 'वीरेन्द्रनगर', municipalities: ['वीरेन्द्रनगर नगरपालिका', 'भेरीगंगा नगरपालिका'] },
  { id: 'dailekh', nameNp: 'दैलेख', nameEn: 'Dailekh', provinceId: 'karnali', headquartersNp: 'नारायण', municipalities: ['नारायण नगरपालिका', 'दुल्लु नगरपालिका'] },
  { id: 'jajarkot', nameNp: 'जाजरकोट', nameEn: 'Jajarkot', provinceId: 'karnali', headquartersNp: 'खलङ्गा', municipalities: ['भेरी नगरपालिका', 'छेडागाड नगरपालिका'] },
  { id: 'dolpa', nameNp: 'डोल्पा', nameEn: 'Dolpa', provinceId: 'karnali', headquartersNp: 'दुनै', municipalities: ['ठूली भेरी नगरपालिका', 'त्रिपुरासुन्दरी नगरपालिका'] },
  { id: 'jumla', nameNp: 'जुम्ला', nameEn: 'Jumla', provinceId: 'karnali', headquartersNp: 'चन्दननाथ', municipalities: ['चन्दननाथ नगरपालिका', 'सिँजा गाउँपालिका'] },
  { id: 'kalikot', nameNp: 'कालीकोट', nameEn: 'Kalikot', provinceId: 'karnali', headquartersNp: 'मान्म', municipalities: ['खाँडाचक्र नगरपालिका', 'तिलागुफा नगरपालिका'] },
  { id: 'mugu', nameNp: 'मुगु', nameEn: 'Mugu', provinceId: 'karnali', headquartersNp: 'गमगढी', municipalities: ['छायाँनाथ रारा नगरपालिका', 'सोरु गाउँपालिका'] },
  { id: 'humla', nameNp: 'हुम्ला', nameEn: 'Humla', provinceId: 'karnali', headquartersNp: 'सिमकोट', municipalities: ['सिमकोट गाउँपालिका', 'नाम्खा गाउँपालिका'] },
  { id: 'rukum_west', nameNp: 'पश्चिम रुकुम', nameEn: 'Rukum West', provinceId: 'karnali', headquartersNp: 'मुसिकोट', municipalities: ['मुसिकोट नगरपालिका', 'चौरजहारी नगरपालिका'] },

  // Sudurpashchim (9)
  { id: 'bajura', nameNp: 'बाजुरा', nameEn: 'Bajura', provinceId: 'sudurpashchim', headquartersNp: 'मार्तडी', municipalities: ['बडीमालिका नगरपालिका', 'बूढीनन्दा नगरपालिका'] },
  { id: 'bajhang', nameNp: 'बझाङ', nameEn: 'Bajhang', provinceId: 'sudurpashchim', headquartersNp: 'चैनपुर', municipalities: ['जयपृथ्वी नगरपालिका', 'बित्थडचिर गाउँपालिका'] },
  { id: 'achham', nameNp: 'अछाम', nameEn: 'Achham', provinceId: 'sudurpashchim', headquartersNp: 'मङ्गलसेन', municipalities: ['मङ्गलसेन नगरपालिका', 'साँफेबगर नगरपालिका'] },
  { id: 'doti', nameNp: 'डोटी', nameEn: 'Doti', provinceId: 'sudurpashchim', headquartersNp: 'सिलगढी', municipalities: ['दिपायल सिलगढी नगरपालिका', 'शिखर नगरपालिका'] },
  { id: 'kailali', nameNp: 'कैलाली', nameEn: 'Kailali', provinceId: 'sudurpashchim', headquartersNp: 'धनगढी', municipalities: ['धनगढी उपमहानगरपालिका', 'गोदावरी नगरपालिका', 'टीकापुर नगरपालिका'] },
  { id: 'kanchanpur', nameNp: 'कञ्चनपुर', nameEn: 'Kanchanpur', provinceId: 'sudurpashchim', headquartersNp: 'महेन्द्रनगर', municipalities: ['भीमदत्त नगरपालिका', 'वेदकोट नगरपालिका'] },
  { id: 'dadeldhura', nameNp: 'डडेल्धुरा', nameEn: 'Dadeldhura', provinceId: 'sudurpashchim', headquartersNp: 'अमरगढी', municipalities: ['अमरगढी नगरपालिका', 'परशुराम नगरपालिका'] },
  { id: 'baitadi', nameNp: 'बैतडी', nameEn: 'Baitadi', provinceId: 'sudurpashchim', headquartersNp: 'गढी', municipalities: ['दशरथचन्द नगरपालिका', 'पाटन नगरपालिका'] },
  { id: 'darchula', nameNp: 'दार्चुला', nameEn: 'Darchula', provinceId: 'sudurpashchim', headquartersNp: 'खलङ्गा', municipalities: ['महाकाली नगरपालिका', 'शैल्यशिखर नगरपालिका'] },
];

export const MAIN_CATEGORIES = [
  'राष्ट्रिय',
  'राजनीति',
  'अर्थतन्त्र',
  'समाज',
  'खोजमूलक',
  'विचार',
  'खेलकुद',
  'मनोरञ्जन तथा संस्कृति',
  'प्रविधि',
  'स्वास्थ्य',
  'शिक्षा',
  'कृषि',
  'पर्यटन',
  'पूर्वाधार',
  'अन्तर्राष्ट्रिय',
];

export const PROVINCE_SUBSECTIONS = [
  'ताजा समाचार',
  'राजनीति',
  'अर्थतन्त्र',
  'शिक्षा',
  'स्वास्थ्य',
  'कृषि',
  'पर्यटन',
  'पूर्वाधार',
  'समाज',
  'अपराध तथा सुरक्षा',
  'खेलकुद',
  'संस्कृति',
  'स्थानीय तह',
];

export function getProvinceById(provinceId: string): ProvinceInfo | undefined {
  return PROVINCES.find((p) => p.id === provinceId);
}

export function getDistrictById(districtId: string): DistrictInfo | undefined {
  return DISTRICTS.find((d) => d.id === districtId);
}

export function getDistrictsByProvince(provinceId: string): DistrictInfo[] {
  return DISTRICTS.filter((d) => d.provinceId === provinceId);
}

export function getProvinceByDistrict(districtId: string): ProvinceInfo | undefined {
  const district = getDistrictById(districtId);
  if (!district) return undefined;
  return getProvinceById(district.provinceId);
}
