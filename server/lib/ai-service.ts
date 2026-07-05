import axios from 'axios';
import * as https from 'https';

export interface AIAnalysisResult {
  isDuplicate?: boolean;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  isRelevant?: boolean;
  confidence?: number;
  reasoning?: string;
  duplicateIds?: string[];
  isSpam?: boolean;
  spamScore?: number;
  spamReasons?: string[];
  imageValid?: boolean;
  imageConfidence?: number;
  imageAnalysis?: string;
}

export interface ComplaintData {
  id?: string;
  title: string;
  description: string;
  category: string;
  address: string;
  city?: string;
  reporterName?: string;
  reporterPhone?: string;
  coordinates?: { lat: number; lng: number };
  imageUrl?: string;
  createdAt?: Date;
}

export interface ComplaintSubmissionData extends ComplaintData {
  reporterName: string;
  reporterPhone: string;
  coordinates: { lat: number; lng: number };
}

export interface SpamDetectionResult {
  isSpam: boolean;
  spamScore: number; // 0-100
  detectionReasons: {
    duplicateLocation: boolean;
    duplicateUser: boolean;
    rapidSubmission: boolean;
    suspiciousContent: boolean;
    imageContentMismatch: boolean;
  };
  confidence: number;
  recommendation: 'approve' | 'flag' | 'reject';
  reasoning: string;
}

export interface ImageValidationResult {
  isValid: boolean;
  confidence: number;
  analysis: string;
  matchesCategory: boolean;
  matchesDescription: boolean;
  detectedObjects: string[];
  reasoning: string;
}

class AIService {
  private apiKey: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = 'AIzaSyDsDx4U9GjWYRizf2njBkTq1KlplxlxGGI';
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
  }

  private async makeGeminiRequest(prompt: string): Promise<string> {
    try {
      const response = await axios.post(
        this.baseUrl,
        {
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
          'X-goog-api-key': this.apiKey
          },
          httpsAgent: new https.Agent({
            rejectUnauthorized: false,
          }),
        }
      );

      return response.data.candidates[0]?.content?.parts[0]?.text || '';
    } catch (error) {
      console.error('Gemini API Error:', error);
      throw new Error('Failed to get AI analysis');
    }
  }

  // Task 1: Detect duplicate complaints
  async detectDuplicates(
    newComplaint: ComplaintData, 
    existingComplaints: ComplaintData[]
  ): Promise<AIAnalysisResult> {
    const prompt = `
You are an AI assistant helping to detect duplicate civic complaints in a government portal. 

Analyze if the new complaint is a duplicate of any existing complaints. Consider:
- Similar titles and descriptions
- Same or nearby locations
- Same category of problem
- Minor variations in wording should be considered as potential duplicates

New Complaint:
Title: "${newComplaint.title}"
Description: "${newComplaint.description}"
Category: "${newComplaint.category}"
Address: "${newComplaint.address}"
City: "${newComplaint.city || 'Not specified'}"

Existing Complaints:
${existingComplaints.map((complaint, index) => `
${index + 1}. ID: ${complaint.id}
   Title: "${complaint.title}"
   Description: "${complaint.description}"
   Category: "${complaint.category}"
   Address: "${complaint.address}"
   City: "${complaint.city || 'Not specified'}"
`).join('')}

Respond in the following JSON format only:
{
  "isDuplicate": true/false,
  "confidence": 0.0-1.0,
  "duplicateIds": ["id1", "id2"] or [],
  "reasoning": "Brief explanation of why this is or isn't a duplicate"
}
`;

    try {
      const response = await this.makeGeminiRequest(prompt);
      const cleanedResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedResponse);
    } catch (error) {
      console.error('Error in duplicate detection:', error);
      return {
        isDuplicate: false,
        confidence: 0,
        duplicateIds: [],
        reasoning: 'Error in AI analysis'
      };
    }
  }

  // Task 2: Assign priority based on severity
  async assignPriority(complaint: ComplaintData): Promise<AIAnalysisResult> {
    const prompt = `
You are an AI assistant helping to prioritize civic complaints based on their severity and impact.

Analyze the following complaint and assign a priority level:
- URGENT: Life-threatening, major infrastructure failures, public safety hazards
- HIGH: Significant inconvenience, potential health risks, major utility issues  
- MEDIUM: Moderate inconvenience, general maintenance needs, minor infrastructure issues
- LOW: Cosmetic issues, minor inconveniences, non-critical matters

Complaint Details:
Title: "${complaint.title}"
Description: "${complaint.description}"
Category: "${complaint.category}"
Address: "${complaint.address}"
City: "${complaint.city || 'Not specified'}"

Common urgent issues: Water contamination, gas leaks, major road collapses, electrical hazards
Common high issues: Water supply disruption, major potholes, streetlight failures, sewerage overflow
Common medium issues: Minor potholes, garbage collection delays, park maintenance
Common low issues: Noise complaints, minor cosmetic issues, parking problems

Respond in the following JSON format only:
{
  "priority": "urgent"/"high"/"medium"/"low",
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation of the priority assignment"
}
`;

    try {
      const response = await this.makeGeminiRequest(prompt);
      const cleanedResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedResponse);
    } catch (error) {
      console.error('Error in priority assignment:', error);
      return {
        priority: 'medium',
        confidence: 0,
        reasoning: 'Error in AI analysis'
      };
    }
  }

  // Task 3: Detect irrelevant/unwanted complaints
  async detectIrrelevantContent(complaint: ComplaintData): Promise<AIAnalysisResult> {
    const prompt = `
You are an AI assistant helping to filter irrelevant or inappropriate civic complaints in a government portal.

A complaint should be marked as IRRELEVANT if it:
- Is not related to civic/public infrastructure issues
- Contains spam, advertisements, or promotional content
- Is abusive, offensive, or inappropriate language
- Is a personal dispute unrelated to civic matters
- Contains completely nonsensical or gibberish content
- Is a test submission or placeholder text
- Relates to private property disputes between individuals
- Is about services not handled by civic authorities

A complaint should be marked as RELEVANT if it relates to:
- Public infrastructure (roads, bridges, utilities)
- Municipal services (water, electricity, waste management)
- Public safety concerns
- Parks and public spaces
- Transportation and traffic issues
- Environmental concerns affecting the community

Analyze this complaint:
Title: "${complaint.title}"
Description: "${complaint.description}"
Category: "${complaint.category}"
Address: "${complaint.address}"
City: "${complaint.city || 'Not specified'}"

Respond in the following JSON format only:
{
  "isRelevant": true/false,
  "confidence": 0.0-1.0,
  "reasoning": "Brief explanation of why this is relevant or irrelevant to civic matters"
}
`;

    try {
      const response = await this.makeGeminiRequest(prompt);
      const cleanedResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleanedResponse);
    } catch (error) {
      console.error('Error in relevance detection:', error);
      return {
        isRelevant: true,
        confidence: 0,
        reasoning: 'Error in AI analysis'
      };
    }
  }

  // Enhanced: Select the best complaint from a group of duplicates
  async selectBestComplaint(complaints: ComplaintData[]): Promise<{
    bestComplaint: ComplaintData;
    reasoning: string;
  }> {
    const prompt = `
You are an AI assistant helping to identify the best complaint from a group of duplicate complaints.

Analyze the following complaints and select the ONE that has:
- Most detailed and descriptive content
- Clearest location information
- Most comprehensive problem description
- Best quality reporting (complete information)

Complaints to analyze:
${complaints.map((complaint, index) => `
${index + 1}. ID: ${complaint.id}
   Title: "${complaint.title}"
   Description: "${complaint.description}"
   Category: "${complaint.category}"
   Address: "${complaint.address}"
   City: "${complaint.city || 'Not specified'}"
`).join('')}

Respond in the following JSON format only:
{
  "bestComplaintId": "id_of_best_complaint",
  "reasoning": "Brief explanation of why this complaint is the best described and most complete"
}
`;

    try {
      const response = await this.makeGeminiRequest(prompt);
      const cleanedResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const result = JSON.parse(cleanedResponse);
      
      const bestComplaint = complaints.find(c => c.id === result.bestComplaintId) || complaints[0];
      return {
        bestComplaint,
        reasoning: result.reasoning || 'Selected based on completeness'
      };
    } catch (error) {
      console.error('Error selecting best complaint:', error);
      return {
        bestComplaint: complaints[0], // Fallback to first complaint
        reasoning: 'Error in AI analysis, selected first complaint'
      };
    }
  }

  // Enhanced: Batch process multiple complaints for duplicates with better analysis
  async findAllDuplicates(complaints: ComplaintData[]): Promise<{
    duplicateGroups: { 
      bestComplaint: ComplaintData; 
      duplicates: ComplaintData[];
      reasoning: string;
    }[];
    totalDuplicates: number;
  }> {
    const duplicateGroups: { 
      bestComplaint: ComplaintData; 
      duplicates: ComplaintData[];
      reasoning: string;
    }[] = [];
    const processedIds = new Set<string>();

    for (let i = 0; i < complaints.length; i++) {
      const currentComplaint = complaints[i];
      
      if (processedIds.has(currentComplaint.id!)) continue;

      const remainingComplaints = complaints.slice(i + 1);
      const result = await this.detectDuplicates(currentComplaint, remainingComplaints);

      if (result.isDuplicate && result.duplicateIds && result.duplicateIds.length > 0) {
        const duplicates = complaints.filter(c => result.duplicateIds!.includes(c.id!));
        
        // Include the current complaint in the analysis for best selection
        const allSimilarComplaints = [currentComplaint, ...duplicates];
        
        // Select the best complaint from this group
        const bestSelection = await this.selectBestComplaint(allSimilarComplaints);
        
        // The duplicates are all complaints except the best one
        const finalDuplicates = allSimilarComplaints.filter(c => c.id !== bestSelection.bestComplaint.id);
        
        duplicateGroups.push({
          bestComplaint: bestSelection.bestComplaint,
          duplicates: finalDuplicates,
          reasoning: bestSelection.reasoning
        });

        // Mark all as processed
        allSimilarComplaints.forEach(complaint => processedIds.add(complaint.id!));
      }
    }

    const totalDuplicates = duplicateGroups.reduce((sum, group) => sum + group.duplicates.length, 0);

    return { duplicateGroups, totalDuplicates };
  }

  // New: Generate merge information for complaints
  async generateMergeInfo(masterComplaint: ComplaintData, duplicateComplaints: ComplaintData[]): Promise<{
    mergedTitle?: string;
    mergedDescription?: string;
    additionalInfo: string[];
  }> {
    const prompt = `
You are an AI assistant helping to merge duplicate civic complaints into a comprehensive master complaint.

Master Complaint (keep this as primary):
Title: "${masterComplaint.title}"
Description: "${masterComplaint.description}"

Duplicate Complaints (extract useful additional information):
${duplicateComplaints.map((complaint, index) => `
${index + 1}. Title: "${complaint.title}"
   Description: "${complaint.description}"
   Reporter: "${complaint.reporterName || 'Unknown'}"
`).join('')}

Task:
1. Keep the master complaint's title and description as primary
2. Extract any additional useful information from duplicates that's not in the master
3. Create a list of additional info that can be appended

Respond in the following JSON format only:
{
  "additionalInfo": ["useful info 1", "useful info 2", "etc"],
  "summary": "Brief summary of what was merged"
}
`;

    try {
      const response = await this.makeGeminiRequest(prompt);
      const cleanedResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const result = JSON.parse(cleanedResponse);
      
      return {
        additionalInfo: result.additionalInfo || [],
      };
    } catch (error) {
      console.error('Error generating merge info:', error);
      return {
        additionalInfo: duplicateComplaints.map(c => `Additional report from ${c.reporterName}: ${c.title}`)
      };
    }
  }

  // SPAM DETECTION METHODS

  // Comprehensive spam detection
  async detectSpam(
    newComplaint: ComplaintSubmissionData, 
    recentComplaints: ComplaintData[],
    userSubmissionHistory: ComplaintData[]
  ): Promise<SpamDetectionResult> {
    let spamScore = 0;
    const detectionReasons = {
      duplicateLocation: false,
      duplicateUser: false,
      rapidSubmission: false,
      suspiciousContent: false,
      imageContentMismatch: false,
    };

    // Check for location-based spam (same coordinates within small radius)
    const locationSpam = this.checkLocationSpam(newComplaint, recentComplaints);
    if (locationSpam.isSpam) {
      spamScore += 30;
      detectionReasons.duplicateLocation = true;
    }

    // Check for user-based spam (same user multiple submissions)
    const userSpam = this.checkUserSpam(newComplaint, userSubmissionHistory);
    if (userSpam.isSpam) {
      spamScore += 25;
      detectionReasons.duplicateUser = true;
    }

    // Check for rapid submission patterns
    const rapidSubmission = this.checkRapidSubmission(newComplaint, userSubmissionHistory);
    if (rapidSubmission.isSpam) {
      spamScore += 20;
      detectionReasons.rapidSubmission = true;
    }

    // Use AI to detect suspicious content patterns
    const contentAnalysis = await this.analyzeSuspiciousContent(newComplaint);
    if (contentAnalysis.isSuspicious) {
      spamScore += contentAnalysis.severity * 15;
      detectionReasons.suspiciousContent = true;
    }

    // Validate image against complaint if image exists
    if (newComplaint.imageUrl) {
      const imageValidation = await this.validateComplaintImage(newComplaint);
      if (!imageValidation.isValid) {
        spamScore += 10;
        detectionReasons.imageContentMismatch = true;
      }
    }

    const confidence = Math.min(spamScore / 100, 1.0);
    const isSpam = spamScore >= 70; // 70+ is considered spam
    
    let recommendation: 'approve' | 'flag' | 'reject';
    if (spamScore >= 85) recommendation = 'reject';
    else if (spamScore >= 50) recommendation = 'flag';
    else recommendation = 'approve';

    const reasoning = this.generateSpamReasoning(detectionReasons, spamScore);

    return {
      isSpam,
      spamScore,
      detectionReasons,
      confidence,
      recommendation,
      reasoning
    };
  }

  // Check for location-based spam patterns
  private checkLocationSpam(
    newComplaint: ComplaintSubmissionData, 
    recentComplaints: ComplaintData[]
  ): { isSpam: boolean; matchCount: number } {
    const RADIUS_METERS = 50; // 50 meter radius
    const TIME_WINDOW_HOURS = 24; // Within 24 hours
    const MAX_COMPLAINTS_PER_LOCATION = 3;

    const now = new Date();
    const timeThreshold = new Date(now.getTime() - TIME_WINDOW_HOURS * 60 * 60 * 1000);

    let matchCount = 0;
    
    for (const complaint of recentComplaints) {
      if (!complaint.coordinates || !complaint.createdAt) continue;
      
      if (new Date(complaint.createdAt) < timeThreshold) continue;
      
      const distance = this.calculateDistance(
        newComplaint.coordinates.lat,
        newComplaint.coordinates.lng,
        complaint.coordinates.lat,
        complaint.coordinates.lng
      );
      
      if (distance <= RADIUS_METERS) {
        matchCount++;
      }
    }
    
    return {
      isSpam: matchCount >= MAX_COMPLAINTS_PER_LOCATION,
      matchCount
    };
  }

  // Check for user-based spam patterns
  private checkUserSpam(
    newComplaint: ComplaintSubmissionData,
    userHistory: ComplaintData[]
  ): { isSpam: boolean; submissionCount: number } {
    const TIME_WINDOW_HOURS = 24;
    const MAX_SUBMISSIONS_PER_DAY = 5;
    
    const now = new Date();
    const timeThreshold = new Date(now.getTime() - TIME_WINDOW_HOURS * 60 * 60 * 1000);
    
    const recentSubmissions = userHistory.filter(complaint => 
      complaint.createdAt && new Date(complaint.createdAt) >= timeThreshold
    );
    
    return {
      isSpam: recentSubmissions.length >= MAX_SUBMISSIONS_PER_DAY,
      submissionCount: recentSubmissions.length
    };
  }

  // Check for rapid submission patterns
  private checkRapidSubmission(
    newComplaint: ComplaintSubmissionData,
    userHistory: ComplaintData[]
  ): { isSpam: boolean; intervalMinutes: number } {
    const MIN_INTERVAL_MINUTES = 10; // Minimum 10 minutes between submissions
    
    if (userHistory.length === 0) return { isSpam: false, intervalMinutes: Infinity };
    
    // Sort by creation time, most recent first
    const sortedHistory = userHistory
      .filter(c => c.createdAt)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
    
    if (sortedHistory.length === 0) return { isSpam: false, intervalMinutes: Infinity };
    
    const lastSubmission = sortedHistory[0];
    const now = new Date();
    const intervalMs = now.getTime() - new Date(lastSubmission.createdAt!).getTime();
    const intervalMinutes = intervalMs / (1000 * 60);
    
    return {
      isSpam: intervalMinutes < MIN_INTERVAL_MINUTES,
      intervalMinutes
    };
  }

  // Use AI to analyze suspicious content
  async analyzeSuspiciousContent(complaint: ComplaintSubmissionData): Promise<{
    isSuspicious: boolean;
    severity: number; // 0-1
    reasons: string[];
  }> {
    const prompt = `
Analyze this civic complaint for spam/fake content patterns:

Title: "${complaint.title}"
Description: "${complaint.description}"
Category: "${complaint.category}"
Address: "${complaint.address}"
Reporter: "${complaint.reporterName}"

Look for these suspicious patterns:
1. Generic/template-like language
2. Repetitive phrases or copy-paste content
3. Inappropriate content for civic complaints
4. Nonsensical or gibberish text
5. Overly promotional or commercial language
6. Test submissions or placeholder text
7. Extremely vague descriptions without specific details
8. Inconsistencies between title, description, and category

Respond in JSON format only:
{
  "isSuspicious": true/false,
  "severity": 0.0-1.0,
  "reasons": ["reason1", "reason2"],
  "confidence": 0.0-1.0
}
`;

    try {
      const response = await this.makeGeminiRequest(prompt);
      const cleanedResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const result = JSON.parse(cleanedResponse);
      
      return {
        isSuspicious: result.isSuspicious || false,
        severity: result.severity || 0,
        reasons: result.reasons || []
      };
    } catch (error) {
      console.error('Error analyzing suspicious content:', error);
      return {
        isSuspicious: false,
        severity: 0,
        reasons: []
      };
    }
  }

  // Validate image against complaint description
  async validateComplaintImage(complaint: ComplaintSubmissionData): Promise<ImageValidationResult> {
    if (!complaint.imageUrl) {
      return {
        isValid: true, // No image to validate
        confidence: 1.0,
        analysis: 'No image provided',
        matchesCategory: true,
        matchesDescription: true,
        detectedObjects: [],
        reasoning: 'No image attachment'
      };
    }

    const prompt = `
Analyze if this image matches the complaint description and category.

Complaint Details:
Title: "${complaint.title}"
Description: "${complaint.description}"
Category: "${complaint.category}"
Image URL: ${complaint.imageUrl}

Common civic categories and what images should show:
- Road Maintenance: Potholes, damaged roads, broken pavement
- Water Supply: Water leaks, pipe issues, flooding, water quality
- Electricity: Broken poles, fallen wires, streetlight issues
- Waste Management: Garbage accumulation, overflowing bins, littering
- Public Safety: Hazards, unsafe conditions, security issues

Note: I cannot actually view the image, but analyze based on the URL pattern and complaint context if this seems like a legitimate civic complaint with appropriate supporting evidence.

Respond in JSON format only:
{
  "isValid": true/false,
  "confidence": 0.0-1.0,
  "matchesCategory": true/false,
  "matchesDescription": true/false,
  "analysis": "Brief analysis",
  "detectedConcerns": ["concern1", "concern2"],
  "reasoning": "Explanation of validation"
}
`;

    try {
      const response = await this.makeGeminiRequest(prompt);
      const cleanedResponse = response.replace(/```json\n?|\n?```/g, '').trim();
      const result = JSON.parse(cleanedResponse);
      
      return {
        isValid: result.isValid || false,
        confidence: result.confidence || 0,
        analysis: result.analysis || '',
        matchesCategory: result.matchesCategory || false,
        matchesDescription: result.matchesDescription || false,
        detectedObjects: result.detectedConcerns || [],
        reasoning: result.reasoning || ''
      };
    } catch (error) {
      console.error('Error validating complaint image:', error);
      return {
        isValid: true, // Default to valid if analysis fails
        confidence: 0,
        analysis: 'Error in image analysis',
        matchesCategory: true,
        matchesDescription: true,
        detectedObjects: [],
        reasoning: 'Unable to analyze image'
      };
    }
  }

  // Calculate distance between two coordinates (Haversine formula)
  private calculateDistance(
    lat1: number, lon1: number, 
    lat2: number, lon2: number
  ): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  // Generate human-readable spam detection reasoning
  private generateSpamReasoning(
    reasons: SpamDetectionResult['detectionReasons'],
    score: number
  ): string {
    const activeReasons: string[] = [];
    
    if (reasons.duplicateLocation) {
      activeReasons.push('Multiple complaints from same location');
    }
    if (reasons.duplicateUser) {
      activeReasons.push('Excessive submissions from same user');
    }
    if (reasons.rapidSubmission) {
      activeReasons.push('Rapid consecutive submissions');
    }
    if (reasons.suspiciousContent) {
      activeReasons.push('Suspicious content patterns detected');
    }
    if (reasons.imageContentMismatch) {
      activeReasons.push('Image does not match complaint description');
    }
    
    if (activeReasons.length === 0) {
      return 'Complaint appears legitimate with no spam indicators';
    }
    
    return `Spam score: ${score}/100. Detected issues: ${activeReasons.join(', ')}`;
  }

  // Batch analyze multiple complaints for spam patterns
  async batchSpamAnalysis(complaints: ComplaintSubmissionData[]): Promise<{
    totalAnalyzed: number;
    spamDetected: number;
    flaggedForReview: number;
    results: (SpamDetectionResult & { complaintId: string })[];
  }> {
    const results: (SpamDetectionResult & { complaintId: string })[] = [];
    let spamDetected = 0;
    let flaggedForReview = 0;
    
    for (let i = 0; i < complaints.length; i++) {
      const complaint = complaints[i];
      const otherComplaints = complaints.filter(c => c.id !== complaint.id);
      const userHistory = otherComplaints.filter(c => c.reporterPhone === complaint.reporterPhone);
      
      const spamResult = await this.detectSpam(complaint, otherComplaints, userHistory);
      
      results.push({
        ...spamResult,
        complaintId: complaint.id || 'unknown'
      });
      
      if (spamResult.isSpam) spamDetected++;
      if (spamResult.recommendation === 'flag') flaggedForReview++;
    }
    
    return {
      totalAnalyzed: complaints.length,
      spamDetected,
      flaggedForReview,
      results
    };
  }
}

export const aiService = new AIService();