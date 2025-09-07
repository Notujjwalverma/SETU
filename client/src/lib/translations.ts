export const translations = {
  en: {
    // Header
    "सिविक पोर्टल": "Civic Portal",
    "झारखंड सिविक पोर्टल": "Jharkhand Civic Portal",
    "झारखंड सरकार": "Government of Jharkhand",
    "होम": "Home",
    "शिकायत दर्ज करें": "Report Issue",
    "शिकायत ट्रैक करें": "Track Complaint",
    "के बारे में": "About",

    // Home Page
    "मिलकर बनाएं बेहतर झारखंड": "Building Better Jharkhand Together",
    "सिविक समस्याओं की रिपोर्ट करें और अपने समुदाय के बुनियादी ढांचे में सुधार में मदद करें": "Report civic issues and help improve your community's infrastructure",
    "यह कैसे काम करता है": "How It Works",
    "1. समस्या रिपोर्ट करें": "1. Report Issue",
    "2. सत्यापन प्राप्त करें": "2. Get Verified",
    "3. प्रगति ट्रैक करें": "3. Track Progress",
    "आप जिन सामान्य समस्याओं की रिपोर्ट कर सकते हैं": "Common Issues You Can Report",
    "गड्ढे": "Potholes",
    "जल भराव": "Water Logging",
    "स्ट्रीट लाइट": "Street Lights",
    "कचरा": "Garbage",
    "अन्य": "Other",

    // Report Issue Page
    "सिविक समस्या की रिपोर्ट करें": "Report a Civic Issue",
    "समस्या शीर्षक *": "Issue Title *",
    "समस्या श्रेणी *": "Issue Category *",
    "विस्तृत विवरण *": "Detailed Description *",
    "पता/स्थान *": "Address/Location *",
    "जीपीएस स्थान": "GPS Location",
    "अक्षांश": "Latitude",
    "रेखांश": "Longitude",
    "पता लगाएं": "Detect",
    "छवि अपलोड करें *": "Upload Image *",
    "वीडियो अपलोड करें (वैकल्पिक)": "Upload Video (Optional)",
    "शिकायत जमा करें": "Submit Complaint",
    "रीसेट": "Reset",
    "शिकायत आईडी:": "Complaint ID:",

    // Track Complaint Page
    "अपनी शिकायत को ट्रैक करें": "Track Your Complaint",
    "ट्रैक करें": "Track",
    "स्थिति समयरेखा": "Status Timeline",
    "विवरण": "Description",
    "स्थान": "Location",
    "संलग्न मीडिया": "Attached Media",
    "कोई शिकायत नहीं मिली": "No complaint found",

    // About Page
    "झारखंड सिविक पोर्टल के बारे में": "About SETU - Jharkhand Civic Portal",
    "हमारी दृष्टि और मिशन": "Our Vision & Mission",
    "दृष्टि": "Vision",
    "मिशन": "Mission",
    "हम झारखंड की कैसे मदद करते हैं": "How We Help Jharkhand",
    "एक नागरिक के रूप में आपके अधिकार": "Your Rights as a Citizen",
    "शिकायतों को कैसे संभाला जाता है": "How Complaints Are Handled",

    // Status
    "Reported": "Reported",
    "Verified": "Verified", 
    "Assigned": "Assigned",
    "Resolved": "Resolved",

    // Messages
    "स्थान सफलतापूर्वक प्राप्त हुआ": "Location detected successfully",
    "शिकायत सफलतापूर्वक जमा की गई": "Complaint submitted successfully",
    "कृपया सभी आवश्यक फ़ील्ड भरें": "Please fill all required fields",
  },
  hi: {
    // All Hindi translations are the keys themselves
  }
};

export type TranslationKey = keyof typeof translations.en;
