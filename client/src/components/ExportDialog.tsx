import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Download, 
  Calendar, 
  Clock, 
  Filter, 
  FileSpreadsheet,
  Database,
  CheckCircle2 
} from "lucide-react";
import { format } from "date-fns";
import * as XLSX from 'xlsx';

interface ExportFilters {
  timeline: string;
  startDate?: string;
  endDate?: string;
  dataTypes: string[];
  status?: string;
  priority?: string;
  category?: string;
  includeStaffDetails: boolean;
  includeProgressDetails: boolean;
  includeMediaUrls: boolean;
}

export default function ExportDialog() {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [filters, setFilters] = useState<ExportFilters>({
    timeline: "last24h",
    dataTypes: ["complaints"],
    status: "all",
    priority: "all",
    category: "all",
    includeStaffDetails: true,
    includeProgressDetails: true,
    includeMediaUrls: true,
  });

  const exportDataMutation = useMutation({
    mutationFn: async (exportFilters: ExportFilters) => {
      // Build query parameters based on filters
      const params = new URLSearchParams();
      
      // Timeline handling
      if (exportFilters.timeline === "custom") {
        if (exportFilters.startDate) params.append("startDate", exportFilters.startDate);
        if (exportFilters.endDate) params.append("endDate", exportFilters.endDate);
      } else {
        params.append("timeline", exportFilters.timeline);
      }
      
      // Other filters
      if (exportFilters.status && exportFilters.status !== "all") params.append("status", exportFilters.status);
      if (exportFilters.priority && exportFilters.priority !== "all") params.append("priority", exportFilters.priority);
      if (exportFilters.category && exportFilters.category !== "all") params.append("category", exportFilters.category);
      
      params.append("includeStaffDetails", exportFilters.includeStaffDetails.toString());
      params.append("includeProgressDetails", exportFilters.includeProgressDetails.toString());
      params.append("includeMediaUrls", exportFilters.includeMediaUrls.toString());
      params.append("dataTypes", exportFilters.dataTypes.join(","));

      const response = await apiRequest("GET", `/api/export/comprehensive?${params}`);
      return response.json();
    },
    onSuccess: (data: any) => {
      // Create comprehensive Excel workbook
      const workbook = XLSX.utils.book_new();

      // Complaints sheet
      if (filters.dataTypes.includes("complaints") && data.complaints?.length > 0) {
        const complaintsData = data.complaints.map((complaint: any) => {
          const baseData = {
            'Complaint ID': complaint.complaintId,
            'Title': complaint.title,
            'Description': complaint.description,
            'Category': complaint.category,
            'Status': complaint.status,
            'Priority': complaint.priority,
            'Reporter Name': complaint.reporterName,
            'Reporter Phone': complaint.reporterPhone,
            'Reporter Email': complaint.reporterEmail || 'N/A',
            'City': complaint.city,
            'Full Address': complaint.address,
            'Postal Code': complaint.postalCode || 'N/A',
            'Location Coordinates': complaint.coordinates ? `${complaint.coordinates.lat}, ${complaint.coordinates.lng}` : 'N/A',
            'Created At': format(new Date(complaint.createdAt), 'dd/MM/yyyy HH:mm:ss'),
            'Last Updated': format(new Date(complaint.updatedAt), 'dd/MM/yyyy HH:mm:ss'),
          };

          // Add staff details if included
          if (filters.includeStaffDetails && complaint.assignedStaff) {
            Object.assign(baseData, {
              'Assigned Staff Name': complaint.assignedStaff.name,
              'Staff Email': complaint.assignedStaff.email,
              'Staff Phone': complaint.assignedStaff.phone || 'N/A',
              'Staff Department': complaint.assignedStaff.department,
              'Staff Role': complaint.assignedStaff.role,
              'Staff Specialization': complaint.assignedStaff.specialization || 'N/A',
              'Assignment Date': complaint.assignedAt ? format(new Date(complaint.assignedAt), 'dd/MM/yyyy HH:mm:ss') : 'N/A',
            });
          }

          // Add progress details if included
          if (filters.includeProgressDetails && complaint.progressDetails) {
            Object.assign(baseData, {
              'Funds Needed': complaint.progressDetails.fundsNeeded || 0,
              'Estimated Completion': complaint.progressDetails.estimatedCompletion ? format(new Date(complaint.progressDetails.estimatedCompletion), 'dd/MM/yyyy') : 'N/A',
              'Progress Notes': complaint.progressDetails.progressNotes || 'N/A',
              'Progress Last Update': complaint.progressDetails.lastUpdate ? format(new Date(complaint.progressDetails.lastUpdate), 'dd/MM/yyyy HH:mm:ss') : 'N/A',
            });
          }

          // Add media URLs if included
          if (filters.includeMediaUrls) {
            Object.assign(baseData, {
              'Image URL': complaint.imageUrl || 'N/A',
              'Video URL': complaint.videoUrl || 'N/A',
            });
          }

          // Add additional metadata
          Object.assign(baseData, {
            'Days Since Reported': Math.floor((new Date().getTime() - new Date(complaint.createdAt).getTime()) / (1000 * 3600 * 24)),
            'Resolution Time (Days)': complaint.status === 'Resolved' && complaint.resolvedAt ? 
              Math.floor((new Date(complaint.resolvedAt).getTime() - new Date(complaint.createdAt).getTime()) / (1000 * 3600 * 24)) : 'N/A',
            'Is Overdue': complaint.status !== 'Resolved' && 
              Math.floor((new Date().getTime() - new Date(complaint.createdAt).getTime()) / (1000 * 3600 * 24)) > 7 ? 'Yes' : 'No',
          });

          return baseData;
        });

        const complaintsSheet = XLSX.utils.json_to_sheet(complaintsData);
        XLSX.utils.book_append_sheet(workbook, complaintsSheet, "Complaints");
      }

      // Staff sheet
      if (filters.dataTypes.includes("staff") && data.staff?.length > 0) {
        const staffData = data.staff.map((staff: any) => ({
          'Staff ID': staff.id,
          'Name': staff.name,
          'Email': staff.email,
          'Phone': staff.phone || 'N/A',
          'Department': staff.department,
          'Role': staff.role,
          'Position': staff.position || 'N/A',
          'Specialization': staff.specialization || 'N/A',
          'Assigned Area': staff.assignedArea || 'N/A',
          'Status': staff.isActive === 1 ? 'Active' : 'Inactive',
          'Current Assignment': staff.currentAssignment || 'None',
          'Total Assignments': staff.totalAssignments || 0,
          'Completed Tasks': staff.completedTasks || 0,
          'Pending Tasks': staff.pendingTasks || 0,
          'Success Rate': staff.completedTasks && staff.totalAssignments ? 
            `${Math.round((staff.completedTasks / staff.totalAssignments) * 100)}%` : 'N/A',
          'Average Resolution Time': staff.avgResolutionTime || 'N/A',
          'Rating': staff.rating || 'N/A',
          'Joined Date': format(new Date(staff.createdAt), 'dd/MM/yyyy'),
          'Last Active': staff.lastActive ? format(new Date(staff.lastActive), 'dd/MM/yyyy HH:mm:ss') : 'N/A',
          'Is Locked': staff.isLocked ? 'Yes' : 'No',
        }));

        const staffSheet = XLSX.utils.json_to_sheet(staffData);
        XLSX.utils.book_append_sheet(workbook, staffSheet, "Staff");
      }

      // Summary sheet
      const summaryData = [
        { 'Metric': 'Export Date', 'Value': format(new Date(), 'dd/MM/yyyy HH:mm:ss') },
        { 'Metric': 'Export Filters Applied', 'Value': 'Yes' },
        { 'Metric': 'Timeline', 'Value': getTimelineDescription(filters.timeline) },
        { 'Metric': 'Total Complaints', 'Value': data.complaints?.length || 0 },
        { 'Metric': 'Total Staff', 'Value': data.staff?.length || 0 },
        { 'Metric': 'Status Filter', 'Value': filters.status === 'all' ? 'All Statuses' : filters.status },
        { 'Metric': 'Priority Filter', 'Value': filters.priority === 'all' ? 'All Priorities' : filters.priority },
        { 'Metric': 'Category Filter', 'Value': filters.category === 'all' ? 'All Categories' : filters.category },
        { 'Metric': 'Staff Details Included', 'Value': filters.includeStaffDetails ? 'Yes' : 'No' },
        { 'Metric': 'Progress Details Included', 'Value': filters.includeProgressDetails ? 'Yes' : 'No' },
        { 'Metric': 'Media URLs Included', 'Value': filters.includeMediaUrls ? 'Yes' : 'No' },
      ];

      const summarySheet = XLSX.utils.json_to_sheet(summaryData);
      XLSX.utils.book_append_sheet(workbook, summarySheet, "Export Summary");

      // Generate filename
      const timestamp = format(new Date(), 'yyyy-MM-dd_HH-mm-ss');
      const filename = `SETU_Export_${timestamp}.xlsx`;

      // Save the file
      XLSX.writeFile(workbook, filename);

      toast({
        title: "Export Complete",
        description: `Downloaded comprehensive data export: ${filename}`,
      });

      setIsOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Export Failed",
        description: error.message || "Failed to export data",
        variant: "destructive",
      });
    },
  });

  const getTimelineDescription = (timeline: string) => {
    switch (timeline) {
      case "last24h": return "Last 24 Hours";
      case "last7days": return "Last 7 Days";
      case "last30days": return "Last 30 Days";
      case "last90days": return "Last 90 Days";
      case "custom": return filters.startDate && filters.endDate ? 
        `${format(new Date(filters.startDate), 'dd/MM/yyyy')} - ${format(new Date(filters.endDate), 'dd/MM/yyyy')}` : 
        "Custom Range";
      default: return timeline;
    }
  };

  const handleExport = () => {
    exportDataMutation.mutate(filters);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center space-x-2">
          <Download className="h-4 w-4" />
          <span>Export Data</span>
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <FileSpreadsheet className="h-5 w-5" />
            <span>Export Comprehensive Data</span>
          </DialogTitle>
          <DialogDescription>
            Configure your export settings to download detailed Excel reports
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Timeline Selection */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>Timeline Filter</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="timeline">Select Time Period</Label>
                <Select 
                  value={filters.timeline} 
                  onValueChange={(value) => setFilters(prev => ({ ...prev, timeline: value }))}
                >
                  <SelectTrigger id="timeline">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="last24h">Last 24 Hours</SelectItem>
                    <SelectItem value="last7days">Last 7 Days</SelectItem>
                    <SelectItem value="last30days">Last 30 Days</SelectItem>
                    <SelectItem value="last90days">Last 90 Days</SelectItem>
                    <SelectItem value="custom">Custom Date Range</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              {filters.timeline === "custom" && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="date"
                      value={filters.startDate || ""}
                      onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="endDate">End Date</Label>
                    <Input
                      id="endDate"
                      type="date"
                      value={filters.endDate || ""}
                      onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Data Types */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center space-x-2">
                <Database className="h-4 w-4" />
                <span>Data to Export</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="complaints"
                    checked={filters.dataTypes.includes("complaints")}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setFilters(prev => ({ ...prev, dataTypes: [...prev.dataTypes, "complaints"] }));
                      } else {
                        setFilters(prev => ({ ...prev, dataTypes: prev.dataTypes.filter(type => type !== "complaints") }));
                      }
                    }}
                  />
                  <Label htmlFor="complaints">Complaints Data</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="staff"
                    checked={filters.dataTypes.includes("staff")}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setFilters(prev => ({ ...prev, dataTypes: [...prev.dataTypes, "staff"] }));
                      } else {
                        setFilters(prev => ({ ...prev, dataTypes: prev.dataTypes.filter(type => type !== "staff") }));
                      }
                    }}
                  />
                  <Label htmlFor="staff">Staff Data</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Filters */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center space-x-2">
                <Filter className="h-4 w-4" />
                <span>Additional Filters</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Status</Label>
                  <Select 
                    value={filters.status} 
                    onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Statuses</SelectItem>
                      <SelectItem value="Reported">Reported</SelectItem>
                      <SelectItem value="Verified">Verified</SelectItem>
                      <SelectItem value="Assigned">Assigned</SelectItem>
                      <SelectItem value="Resolved">Resolved</SelectItem>
                      <SelectItem value="Rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Priority</Label>
                  <Select 
                    value={filters.priority} 
                    onValueChange={(value) => setFilters(prev => ({ ...prev, priority: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="Normal">Normal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label>Category</Label>
                  <Select 
                    value={filters.category} 
                    onValueChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="Road Maintenance">Road Maintenance</SelectItem>
                      <SelectItem value="Water Supply">Water Supply</SelectItem>
                      <SelectItem value="Electricity">Electricity</SelectItem>
                      <SelectItem value="Waste Management">Waste Management</SelectItem>
                      <SelectItem value="Public Safety">Public Safety</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Advanced Options */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4" />
                <span>Include Additional Details</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="staffDetails"
                  checked={filters.includeStaffDetails}
                  onCheckedChange={(checked) => setFilters(prev => ({ ...prev, includeStaffDetails: !!checked }))}
                />
                <Label htmlFor="staffDetails">Staff Assignment Details</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="progressDetails"
                  checked={filters.includeProgressDetails}
                  onCheckedChange={(checked) => setFilters(prev => ({ ...prev, includeProgressDetails: !!checked }))}
                />
                <Label htmlFor="progressDetails">Progress & Timeline Details</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="mediaUrls"
                  checked={filters.includeMediaUrls}
                  onCheckedChange={(checked) => setFilters(prev => ({ ...prev, includeMediaUrls: !!checked }))}
                />
                <Label htmlFor="mediaUrls">Image & Video URLs</Label>
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="flex justify-end space-x-3 pt-4">
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            disabled={exportDataMutation.isPending || filters.dataTypes.length === 0}
            className="flex items-center space-x-2"
          >
            {exportDataMutation.isPending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="h-4 w-4" />
                <span>Export Excel</span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}