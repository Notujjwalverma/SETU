import express from 'express';
import { storage } from '../storage';
import { aiService } from '../lib/ai-service';
import { requireAdmin, requireAuth } from '../lib/auth-middleware';

const router = express.Router();

// Task 1: Find and remove duplicate complaints
router.post('/duplicates/detect', requireAdmin, async (req, res) => {
  try {
    console.log('🤖 AI: Starting duplicate detection...');
    
    // Get all complaints from storage, excluding deleted and merged ones
    const allComplaints = await storage.getAllComplaints();
    const activeComplaints = allComplaints.filter(complaint => 
      complaint.status !== 'Deleted' && complaint.status !== 'Merged' && complaint.isMerged !== 1
    );
    
    if (activeComplaints.length < 2) {
      return res.json({
        success: true,
        message: 'Not enough active complaints to check for duplicates',
        duplicateGroups: [],
        totalDuplicates: 0
      });
    }

    console.log(`🔍 Analyzing ${activeComplaints.length} active complaints for duplicates...`);
    
    // Convert to AI service format
    const complaintsData = activeComplaints.map(complaint => ({
      id: complaint.id,
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      address: complaint.address,
      city: complaint.city || 'Not specified'
    }));

    // Find duplicates using AI
    const result = await aiService.findAllDuplicates(complaintsData);
    
    console.log(`✅ Found ${result.totalDuplicates} potential duplicates in ${result.duplicateGroups.length} groups`);
    
    res.json({
      success: true,
      duplicateGroups: result.duplicateGroups,
      totalDuplicates: result.totalDuplicates,
      message: `Found ${result.totalDuplicates} potential duplicate complaints`
    });

  } catch (error) {
    console.error('❌ Error in duplicate detection:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to detect duplicates',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Merge confirmed duplicates
router.post('/duplicates/merge', requireAdmin, async (req, res) => {
  try {
    const { duplicateGroups } = req.body;
    
    if (!duplicateGroups || !Array.isArray(duplicateGroups) || duplicateGroups.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid duplicate groups provided'
      });
    }

    console.log(`🔄 Merging ${duplicateGroups.length} duplicate groups...`);
    
    let mergedCount = 0;
    const mergeResults = [];
    
    for (const group of duplicateGroups) {
      if (!group.complaints || group.complaints.length < 2) {
        continue;
      }
      
      // Sort by creation date to keep the oldest as primary
      const allComplaints = await storage.getAllComplaints();
      const groupComplaints = group.complaints
        .map((id: string) => allComplaints.find(c => c.id === id))
        .filter(Boolean)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      if (groupComplaints.length < 2) continue;
      
      const primaryComplaint = groupComplaints[0];
      const duplicates = groupComplaints.slice(1);
      
      // Merge descriptions and update priority if needed
      const mergedDescription = [
        primaryComplaint.description,
        ...duplicates.map((d, idx) => `\n\n--- Merged from duplicate complaint ${idx + 1} (${d.complaintId}) ---\n${d.description}`)
      ].join('');
      
      // Update primary complaint with merged data and merge info
      await storage.updateComplaintDescription(primaryComplaint.complaintId, mergedDescription);
      await storage.updateComplaintMergeInfo(primaryComplaint.complaintId, duplicates.map(d => d.complaintId), `AI merged ${duplicates.length} duplicate complaints`);
      
      // Mark duplicates as merged and reference the primary complaint
      for (const duplicate of duplicates) {
        await storage.updateComplaintStatus(duplicate.complaintId, 'Merged', 'ai-system');
        await storage.markComplaintAsMerged(duplicate.complaintId, primaryComplaint.complaintId, `Merged into complaint ${primaryComplaint.complaintId} by AI`);
      }
      
      mergedCount += duplicates.length;
      mergeResults.push({
        primaryId: primaryComplaint.id,
        mergedIds: duplicates.map(d => d.id),
        primaryComplaintId: primaryComplaint.complaintId
      });
    }
    
    console.log(`✅ Successfully merged ${mergedCount} duplicate complaints`);
    
    res.json({
      success: true,
      message: `Successfully merged ${mergedCount} duplicate complaints`,
      mergedCount,
      mergeResults
    });

  } catch (error) {
    console.error('❌ Error merging duplicates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to merge duplicate complaints',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Remove confirmed duplicates
router.post('/duplicates/remove', requireAdmin, async (req, res) => {
  try {
    const { duplicateIds } = req.body;
    
    if (!duplicateIds || !Array.isArray(duplicateIds) || duplicateIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid duplicate IDs provided'
      });
    }

    console.log(`🗑️ Removing ${duplicateIds.length} duplicate complaints...`);
    
    // Delete duplicate complaints using storage
    // Note: The storage interface doesn't have a direct delete by UUID method, 
    // so we'll need to implement this differently or extend the storage interface
    let removedCount = 0;
    for (const id of duplicateIds) {
      // Find complaint by UUID and get its complaintId
      const allComplaints = await storage.getAllComplaints();
      const complaintToDelete = allComplaints.find(c => c.id === id);
      if (complaintToDelete) {
        // For now, we'll mark it with a special status since storage doesn't have delete
        // In a real implementation, you'd extend the storage interface to support deletion
        await storage.updateComplaintStatus(complaintToDelete.complaintId, 'Deleted', 'ai-system');
        removedCount++;
      }
    }
    
    console.log(`✅ Successfully removed ${removedCount} duplicate complaints`);
    
    res.json({
      success: true,
      message: `Successfully removed ${removedCount} duplicate complaints`,
      removedCount
    });

  } catch (error) {
    console.error('❌ Error removing duplicates:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove duplicate complaints',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Task 2: Assign priority to complaint (used during complaint submission)
router.post('/priority/assign', async (req, res) => {
  try {
    const { complaintId } = req.body;
    
    if (!complaintId) {
      return res.status(400).json({
        success: false,
        message: 'Complaint ID is required'
      });
    }

    // Get complaint from storage - try both UUID and complaintId
    let complaintData;
    
    // First try to find by complaintId (JH format)
    complaintData = await storage.getComplaint(complaintId);
    
    // If not found, try to find by UUID in all complaints
    if (!complaintData) {
      const allComplaints = await storage.getAllComplaints();
      complaintData = allComplaints.find(c => c.id === complaintId);
    }
    
    if (!complaintData) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }
    
    console.log(`🎯 AI: Assigning priority to complaint ${complaintId}...`);
    
    // Get AI priority assignment
    const priorityResult = await aiService.assignPriority({
      title: complaintData.title,
      description: complaintData.description,
      category: complaintData.category,
      address: complaintData.address,
      city: complaintData.city || 'Not specified'
    });

    // Update complaint with AI-assigned priority using storage
    // Use the actual complaintId for the update
    const actualComplaintId = complaintData.complaintId || complaintId;
    await storage.updateComplaintPriority(actualComplaintId, priorityResult.priority || 'medium');
    
    // Note: The current storage interface doesn't support aiAnalysis field
    // In a real implementation, you'd extend the storage to support this

    console.log(`✅ Priority assigned: ${priorityResult.priority} (confidence: ${priorityResult.confidence})`);
    
    res.json({
      success: true,
      priority: priorityResult.priority,
      confidence: priorityResult.confidence,
      reasoning: priorityResult.reasoning,
      message: `Priority assigned: ${priorityResult.priority}`
    });

  } catch (error) {
    console.error('❌ Error in priority assignment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign priority',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Task 3: Detect and remove irrelevant complaints
router.post('/relevance/check', requireAdmin, async (req, res) => {
  try {
    console.log('🔍 AI: Checking all complaints for relevance...');
    
    // Get all complaints from storage, excluding deleted and merged ones
    const allComplaints = await storage.getAllComplaints();
    const activeComplaints = allComplaints.filter(complaint => 
      complaint.status !== 'Deleted' && complaint.status !== 'Merged' && complaint.isMerged !== 1
    );
    
    const irrelevantComplaints = [];
    let checkedCount = 0;
    
    for (const complaint of activeComplaints) {
      try {
        console.log(`Checking relevance: ${checkedCount + 1}/${activeComplaints.length}`);
        
        const relevanceResult = await aiService.detectIrrelevantContent({
          title: complaint.title,
          description: complaint.description,
          category: complaint.category,
          address: complaint.address,
          city: complaint.city || 'Not specified'
        });

        if (!relevanceResult.isRelevant && relevanceResult.confidence && relevanceResult.confidence > 0.7) {
          irrelevantComplaints.push({
            id: complaint.id,
            title: complaint.title,
            description: complaint.description,
            confidence: relevanceResult.confidence,
            reasoning: relevanceResult.reasoning
          });
        }

        checkedCount++;
        
        // Small delay to avoid overwhelming the API
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`Error checking complaint ${complaint.id}:`, error);
        checkedCount++;
      }
    }
    
    console.log(`✅ Relevance check complete. Found ${irrelevantComplaints.length} irrelevant complaints`);
    
    res.json({
      success: true,
      irrelevantComplaints,
      totalChecked: checkedCount,
      message: `Found ${irrelevantComplaints.length} potentially irrelevant complaints`
    });

  } catch (error) {
    console.error('❌ Error in relevance checking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check complaint relevance',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Remove irrelevant complaints
router.post('/relevance/remove', requireAdmin, async (req, res) => {
  try {
    const { irrelevantIds } = req.body;
    
    if (!irrelevantIds || !Array.isArray(irrelevantIds) || irrelevantIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid irrelevant complaint IDs provided'
      });
    }

    console.log(`🗑️ Removing ${irrelevantIds.length} irrelevant complaints...`);
    
    // Delete irrelevant complaints using storage
    let removedCount = 0;
    for (const id of irrelevantIds) {
      // Find complaint by UUID and get its complaintId
      const allComplaints = await storage.getAllComplaints();
      const complaintToDelete = allComplaints.find(c => c.id === id);
      if (complaintToDelete) {
        // Mark as deleted since storage doesn't have direct delete
        await storage.updateComplaintStatus(complaintToDelete.complaintId, 'Deleted', 'ai-system');
        removedCount++;
      }
    }
    
    console.log(`✅ Successfully removed ${removedCount} irrelevant complaints`);
    
    res.json({
      success: true,
      message: `Successfully removed ${removedCount} irrelevant complaints`,
      removedCount
    });

  } catch (error) {
    console.error('❌ Error removing irrelevant complaints:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove irrelevant complaints',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get AI statistics
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    const totalComplaints = await storage.getAllComplaints();
    
    // Note: aiAnalysis field is not available in current storage interface
    const aiProcessedCount = totalComplaints.filter(c => c.priority !== 'Normal').length; // Approximate
    const priorityDistribution = totalComplaints.reduce((acc, complaint) => {
      const priority = complaint.priority || 'medium';
      acc[priority] = (acc[priority] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      success: true,
      stats: {
        totalComplaints: totalComplaints.length,
        aiProcessedCount,
        priorityDistribution,
        aiProcessingRate: totalComplaints.length > 0 ? 
          Math.round((aiProcessedCount / totalComplaints.length) * 100) : 0
      }
    });

  } catch (error) {
    console.error('❌ Error getting AI stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get AI statistics',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;