import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAdmin } from "@/hooks/use-admin";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/hooks/use-language";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Search, 
  Filter,
  Eye,
  UserCheck,
  UserX,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Settings,
  TrendingUp,
  MapPin,
  Calendar,
  Phone,
  User,
  DollarSign,
  Timer,
  FileText,
  Truck,
  Lock,
  Unlock,
  Hash,
  BarChart3,
  LogOut,
  Home,
  AlertCircle,
  Shield
} from "lucide-react";
import { format } from "date-fns";
import { useLocation } from "wouter";
import ExportDialog from "@/components/ExportDialog";

interface AdminComplaint {
  id: string;
  complaintId: string;
  title: string;
  description: string;
  category: string;
  city: string;
  address: string;
  status: 'Reported' | 'Verified' | 'Assigned' | 'Resolved' | 'Rejected' | 'Deleted';
  priority: 'High' | 'Medium' | 'Normal';
  reporterName: string;
  reporterPhone: string;
  createdAt: string;
  updatedAt: string;
  assignedStaff?: {
    id: string;
    name: string;
    email: string;
    specialization: string;
    isLocked: boolean;
  };
  progressDetails?: {
    fundsNeeded: number;
    estimatedCompletion: string;
    progressNotes: string;
    lastUpdate: string;
  };
  imageUrl?: string;
  videoUrl?: string;
}

interface Staff {
  id: string;
  name: string;
  email: string;
  specialization: string;
  isLocked: boolean;
  currentAssignment?: string;
  completedTasks: number;
  rating: number;
}

export default function AdminDashboard() {
  const { user, logout } = useAdmin();
  const { toast } = useToast();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [selectedComplaint, setSelectedComplaint] = useState<AdminComplaint | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStaff, setSelectedStaff] = useState<string>('');
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [deletionReason, setDeletionReason] = useState('');

  // Fetch complaints for admin
  const { data: complaints, isLoading } = useQuery<AdminComplaint[]>({
    queryKey: ['/api/admin/complaints'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/admin/complaints');
      return response.json();
    },
  });

  // Fetch available staff
  const { data: staff } = useQuery<Staff[]>({
    queryKey: ['/api/admin/staff'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/admin/staff');
      return response.json();
    },
  });

  // Mutation for updating complaint status
  const updateStatusMutation = useMutation({
    mutationFn: async ({ complaintId, status, notes, reason }: { complaintId: string; status: string; notes?: string; reason?: string }) => {
      const response = await apiRequest('PUT', `/api/admin/complaints/${complaintId}/status`, { status, notes, reason });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/complaints'] });
      setSelectedComplaint(null);
      setRejectionReason('');
      setDeletionReason('');
      toast({
        title: "Status Updated",
        description: "Complaint status has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Update Failed",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    },
  });

  // Mutation for assigning staff
  const assignStaffMutation = useMutation({
    mutationFn: async ({ complaintId, staffId, notes }: { complaintId: string; staffId: string; notes: string }) => {
      const response = await apiRequest('POST', `/api/admin/complaints/${complaintId}/assign`, { staffId, notes });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/complaints'] });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/staff'] });
      setSelectedComplaint(null);
      setSelectedStaff('');
      setAssignmentNotes('');
      toast({
        title: "Staff Assigned",
        description: "Staff has been assigned successfully and locked",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Assignment Failed",
        description: error.message || "Failed to assign staff",
        variant: "destructive",
      });
    },
  });

  // Mutation for changing priority
  const changePriorityMutation = useMutation({
    mutationFn: async ({ complaintId, priority }: { complaintId: string; priority: string }) => {
      const response = await apiRequest('PUT', `/api/admin/complaints/${complaintId}/priority`, { priority });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/complaints'] });
      setSelectedComplaint(null);
      setSelectedPriority('');
      toast({
        title: "Priority Changed",
        description: "Complaint priority has been updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Priority Update Failed",
        description: error.message || "Failed to change priority",
        variant: "destructive",
      });
    },
  });

  const handleLogout = async () => {
    try {
      await logout();
      setLocation("/admin/login");
    } catch (error) {
      toast({
        title: "Logout Failed",
        description: "Failed to logout",
        variant: "destructive",
      });
    }
  };

  // Filter complaints
  const filteredComplaints = complaints?.filter(complaint => {
    const matchesSearch = complaint.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         complaint.complaintId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         complaint.reporterName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || complaint.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || complaint.priority === filterPriority;
    
    return matchesSearch && matchesStatus && matchesPriority;
  }) || [];

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Reported': return 'bg-yellow-100 text-yellow-800';
      case 'Verified': return 'bg-blue-100 text-blue-800';
      case 'Assigned': return 'bg-purple-100 text-purple-800';
      case 'Resolved': return 'bg-green-100 text-green-800';
      case 'Rejected': return 'bg-red-100 text-red-800';
      case 'Deleted': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get priority color
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-red-100 text-red-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'Normal': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Available staff for assignment (not locked)
  const availableStaff = staff?.filter(s => !s.isLocked) || [];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Enhanced Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center shadow-lg">
                <BarChart3 className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  SETU - Admin Dashboard
                </h1>
                <p className="text-sm text-muted-foreground">
                  Welcome, {user?.name || user?.username}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                onClick={() => setLocation("/")}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <Home className="h-4 w-4" />
                <span>Main Website</span>
              </Button>
              
              <Button
                onClick={() => setLocation("/admin/staff")}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <Users className="h-4 w-4" />
                <span>Staff Management</span>
              </Button>
              
              <Button
                onClick={() => setLocation("/admin/ai")}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <AlertTriangle className="h-4 w-4" />
                <span>AI Management</span>
              </Button>
              
              <Button
                onClick={handleLogout}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Complaint Management Center
          </h1>
          <p className="text-muted-foreground">
            Manage complaints, assign staff and track progress
          </p>
        </div>

        {/* Enhanced Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <FileText className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">Total Complaints</p>
                  <p className="text-2xl font-bold text-blue-600">{complaints?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">Pending</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    {complaints?.filter(c => ['Reported', 'Verified'].includes(c.status)).length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                  <Truck className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">Assigned</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {complaints?.filter(c => c.status === 'Assigned').length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">Resolved</p>
                  <p className="text-2xl font-bold text-green-600">
                    {complaints?.filter(c => c.status === 'Resolved').length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Data Export Section */}
        <Card className="mb-10">
          <CardHeader >
            <CardTitle className="flex items-center mb-5">
              <FileText className="mr-2  h-5 w-5" />
              Data Export & Reporting
            </CardTitle>
            <CardDescription>
              Export comprehensive data reports with advanced filtering options
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-5">
                  Generate detailed Excel reports with complaints, staff data, and analytics.
                  Choose from multiple time ranges and customize the included data fields.
                </p>
                <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                  <span className="flex items-center">
                    <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                    Multi-sheet Excel files
                  </span>
                  <span className="flex items-center">
                    <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                    Custom date ranges
                  </span>
                  <span className="flex items-center">
                    <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                    Comprehensive filtering
                  </span>
                </div>
              </div>
              <ExportDialog />
            </div>
          </CardContent>
        </Card>

        {/* Enhanced Filters and Search */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="search">"Search"</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Complaint ID, title or reporter name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              
              <div>
                <Label>"Status Filter"</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">"All Statuses"</SelectItem>
                    <SelectItem value="Reported">"Reported"</SelectItem>
                    <SelectItem value="Verified">"Verified"</SelectItem>
                    <SelectItem value="Assigned">"Assigned"</SelectItem>
                    <SelectItem value="Resolved">"Resolved"</SelectItem>
                    <SelectItem value="Rejected">"Rejected"</SelectItem>
                    <SelectItem value="Deleted">"Deleted"</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>"Priority Filter"</Label>
                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">"All Priorities"</SelectItem>
                    <SelectItem value="High">"High"</SelectItem>
                    <SelectItem value="Medium">"Medium"</SelectItem>
                    <SelectItem value="Normal">"Normal"</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-end">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setFilterStatus('all');
                    setFilterPriority('all');
                    setSearchTerm('');
                  }}
                >
                  <Filter className="mr-2 h-4 w-4" />
                  "Clear Filters"
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Enhanced Complaints Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5" />
              "Complaints List" ({filteredComplaints.length})
            </CardTitle>
            <CardDescription>
              "Detailed view and management options for all complaints"
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full table-auto">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-2">"ID"</th>
                    <th className="text-left py-3 px-2">"Title"</th>
                    <th className="text-left py-3 px-2">"Category"</th>
                    <th className="text-left py-3 px-2">"Status"</th>
                    <th className="text-left py-3 px-2">"Priority"</th>
                    <th className="text-left py-3 px-2">"Assigned Staff"</th>
                    <th className="text-left py-3 px-2">"Date"</th>
                    <th className="text-left py-3 px-2">"Actions"</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                        <p className="mt-2 text-muted-foreground">"Loading..."</p>
                      </td>
                    </tr>
                  ) : filteredComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-muted-foreground">
                        "No complaints found"
                      </td>
                    </tr>
                  ) : (
                    filteredComplaints.map((complaint) => (
                      <tr key={complaint.id} className="border-b hover:bg-muted/50 transition-colors">
                        <td className="py-3 px-2">
                          <span className="font-mono text-sm">{complaint.complaintId}</span>
                        </td>
                        <td className="py-3 px-2">
                          <div>
                            <p className="font-medium">{complaint.title}</p>
                            <p className="text-sm text-muted-foreground">{complaint.reporterName}</p>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <span className="text-sm">{complaint.category}</span>
                        </td>
                        <td className="py-3 px-2">
                          <Badge className={getStatusColor(complaint.status)}>
                            {complaint.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-2">
                          <Badge className={getPriorityColor(complaint.priority)}>
                            {complaint.priority}
                          </Badge>
                        </td>
                        <td className="py-3 px-2">
                          {complaint.assignedStaff ? (
                            <div className="flex items-center">
                              <div className="flex items-center">
                                {complaint.assignedStaff.isLocked ? (
                                  <Lock className="h-3 w-3 text-red-500 mr-1" />
                                ) : (
                                  <Unlock className="h-3 w-3 text-green-500 mr-1" />
                                )}
                                <span className="text-sm">{complaint.assignedStaff.name}</span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">"Unassigned"</span>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <span className="text-sm">
                            {format(new Date(complaint.createdAt), 'dd MMM')}
                          </span>
                        </td>
                        <td className="py-3 px-2">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => setSelectedComplaint(complaint)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                "View"
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                              {selectedComplaint && (
                                <ComplaintDetailModal
                                  complaint={selectedComplaint}
                                  staff={availableStaff}
                                  onUpdateStatus={updateStatusMutation.mutate}
                                  onAssignStaff={assignStaffMutation.mutate}
                                  onChangePriority={changePriorityMutation.mutate}
                                  selectedStaff={selectedStaff}
                                  setSelectedStaff={setSelectedStaff}
                                  assignmentNotes={assignmentNotes}
                                  setAssignmentNotes={setAssignmentNotes}
                                  selectedPriority={selectedPriority}
                                  setSelectedPriority={setSelectedPriority}
                                  changePriorityMutation={changePriorityMutation}
                                  rejectionReason={rejectionReason}
                                  setRejectionReason={setRejectionReason}
                                  deletionReason={deletionReason}
                                  setDeletionReason={setDeletionReason}
                                />
                              )}
                            </DialogContent>
                          </Dialog>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Complaint Detail Modal Component
interface ComplaintDetailModalProps {
  complaint: AdminComplaint;
  staff: Staff[];
  onUpdateStatus: (data: { complaintId: string; status: string; notes?: string; reason?: string }) => void;
  onAssignStaff: (data: { complaintId: string; staffId: string; notes: string }) => void;
  onChangePriority: (data: { complaintId: string; priority: string }) => void;
  selectedStaff: string;
  setSelectedStaff: (value: string) => void;
  assignmentNotes: string;
  setAssignmentNotes: (value: string) => void;
  selectedPriority: string;
  setSelectedPriority: (value: string) => void;
  changePriorityMutation: any;
  rejectionReason: string;
  setRejectionReason: (value: string) => void;
  deletionReason: string;
  setDeletionReason: (value: string) => void;
}

function ComplaintDetailModal({ 
  complaint, 
  staff, 
  onUpdateStatus, 
  onAssignStaff,
  onChangePriority,
  selectedStaff, 
  setSelectedStaff,
  assignmentNotes,
  setAssignmentNotes,
  selectedPriority,
  setSelectedPriority,
  changePriorityMutation,
  rejectionReason,
  setRejectionReason,
  deletionReason,
  setDeletionReason
}: ComplaintDetailModalProps) {
  const [statusNotes, setStatusNotes] = useState('');

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center justify-between">
          <span>"Complaint Details": {complaint.complaintId}</span>
          <div className="flex gap-2">
            <Badge className={`${complaint.status === 'Reported' ? 'bg-yellow-100 text-yellow-800' : 
              complaint.status === 'Verified' ? 'bg-blue-100 text-blue-800' :
              complaint.status === 'Assigned' ? 'bg-purple-100 text-purple-800' :
              complaint.status === 'Resolved' ? 'bg-green-100 text-green-800' :
              complaint.status === 'Rejected' ? 'bg-red-100 text-red-800' :
              complaint.status === 'Deleted' ? 'bg-gray-100 text-gray-800' :
              'bg-gray-100 text-gray-800'}`}>
              {complaint.status}
            </Badge>
            <Badge className={`${complaint.priority === 'High' ? 'bg-red-100 text-red-800' :
              complaint.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
              'bg-green-100 text-green-800'}`}>
              {complaint.priority} Priority
            </Badge>
          </div>
        </DialogTitle>
      </DialogHeader>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Basic Details */}
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium">"Title"</Label>
            <p className="mt-1 text-sm">{complaint.title}</p>
          </div>
          
          <div>
            <Label className="text-sm font-medium">"Description"</Label>
            <p className="mt-1 text-sm">{complaint.description}</p>
          </div>
          
          <div>
            <Label className="text-sm font-medium">"Category"</Label>
            <p className="mt-1 text-sm">{complaint.category}</p>
          </div>
          
          <div>
            <Label className="text-sm font-medium">"Location"</Label>
            <div className="mt-1 text-sm">
              <div className="flex items-start">
                <MapPin className="h-4 w-4 mt-0.5 mr-2 text-muted-foreground" />
                <div>
                  <p>{complaint.address}</p>
                  <p className="text-muted-foreground">{complaint.city}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reporter & Timeline */}
        <div className="space-y-4">
          <div>
            <Label className="text-sm font-medium">"Reporter Information"</Label>
            <div className="mt-1 text-sm space-y-1">
              <div className="flex items-center">
                <User className="h-4 w-4 mr-2 text-muted-foreground" />
                <span>{complaint.reporterName}</span>
              </div>
              <div className="flex items-center">
                <Phone className="h-4 w-4 mr-2 text-muted-foreground" />
                <span>{complaint.reporterPhone}</span>
              </div>
            </div>
          </div>
          
          <div>
            <Label className="text-sm font-medium">"Timeline"</Label>
            <div className="mt-1 text-sm space-y-1">
              <div className="flex items-center">
                <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                <span>"Reported": {format(new Date(complaint.createdAt), 'dd MMM yyyy, HH:mm')}</span>
              </div>
              <div className="flex items-center">
                <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                <span>"Last Updated": {format(new Date(complaint.updatedAt), 'dd MMM yyyy, HH:mm')}</span>
              </div>
            </div>
          </div>

          {/* Assigned Staff Info */}
          {complaint.assignedStaff && (
            <div>
              <Label className="text-sm font-medium">"Assigned Staff"</Label>
              <div className="mt-1 p-3 bg-muted rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">{complaint.assignedStaff.name}</p>
                    <p className="text-sm text-muted-foreground">{complaint.assignedStaff.specialization}</p>
                    <p className="text-sm text-muted-foreground">{complaint.assignedStaff.email}</p>
                  </div>
                  <div className="flex items-center">
                    {complaint.assignedStaff.isLocked ? (
                      <div className="flex items-center text-red-600">
                        <Lock className="h-4 w-4 mr-1" />
                        <span className="text-sm">"Locked"</span>
                      </div>
                    ) : (
                      <div className="flex items-center text-green-600">
                        <Unlock className="h-4 w-4 mr-1" />
                        <span className="text-sm">"Available"</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Progress Details */}
          {complaint.progressDetails && (
            <div>
              <Label className="text-sm font-medium">"Progress Details"</Label>
              <div className="mt-1 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg space-y-2">
                <div className="flex items-center">
                  <DollarSign className="h-4 w-4 mr-2 text-blue-600" />
                  <span className="text-sm">"Required Funds": ₹{complaint.progressDetails.fundsNeeded}</span>
                </div>
                <div className="flex items-center">
                  <Timer className="h-4 w-4 mr-2 text-blue-600" />
                  <span className="text-sm">"Estimated Completion": {format(new Date(complaint.progressDetails.estimatedCompletion), 'dd MMM yyyy')}</span>
                </div>
                <div>
                  <p className="text-sm font-medium mb-1">"Progress Notes":</p>
                  <p className="text-sm text-muted-foreground">{complaint.progressDetails.progressNotes}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Media */}
      {(complaint.imageUrl || complaint.videoUrl) && (
        <div className="mt-6">
          <Label className="text-sm font-medium">"Uploaded Media"</Label>
          <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {complaint.imageUrl && (
              <img src={complaint.imageUrl} alt="Complaint" className="rounded-lg border max-h-40 object-cover" />
            )}
            {complaint.videoUrl && (
              <video src={complaint.videoUrl} controls className="rounded-lg border max-h-40 object-cover" />
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-8 border-t pt-6">
        <div className="space-y-6">
          {/* Priority Management */}
          <div>
            <Label className="text-sm font-medium mb-3 block">"Priority Management"</Label>
            <div className="flex gap-3 items-center">
              <Select value={selectedPriority} onValueChange={setSelectedPriority}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="High">
                    <div className="flex items-center">
                      <AlertTriangle className="h-4 w-4 mr-2 text-red-500" />
                      <span>"High Priority"</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="Medium">
                    <div className="flex items-center">
                      <Clock className="h-4 w-4 mr-2 text-yellow-500" />
                      <span>"Medium Priority"</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="Normal">
                    <div className="flex items-center">
                      <CheckCircle className="h-4 w-4 mr-2 text-green-500" />
                      <span>"Normal Priority"</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              
              <Button
                onClick={() => {
                  if (selectedPriority && selectedPriority !== complaint.priority) {
                    onChangePriority({ complaintId: complaint.id, priority: selectedPriority });
                  }
                }}
                disabled={!selectedPriority || selectedPriority === complaint.priority || changePriorityMutation.isPending}
                className="bg-orange-600 hover:bg-orange-700"
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                {changePriorityMutation.isPending ? "Updating..." : "Change Priority"}
              </Button>
            </div>
            
            {/* Current Priority Display */}
            <div className="mt-2 text-sm text-muted-foreground">
              Current Priority: 
              <Badge className={`ml-2 ${complaint.priority === 'High' ? 'bg-red-100 text-red-800' :
                complaint.priority === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-green-100 text-green-800'}`}>
                {complaint.priority}
              </Badge>
            </div>
          </div>

          {/* Status Update Actions */}
          {complaint.status !== 'Resolved' && complaint.status !== 'Rejected' && (
            <div>
              <Label className="text-sm font-medium mb-3 block">"Update Status"</Label>
              <div className="flex flex-wrap gap-2">
                {complaint.status === 'Reported' && (
                  <>
                    <Button
                      onClick={() => onUpdateStatus({ complaintId: complaint.id, status: 'Verified', notes: statusNotes })}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      "Verify"
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        if (rejectionReason.trim()) {
                          onUpdateStatus({ 
                            complaintId: complaint.id, 
                            status: 'Rejected', 
                            notes: statusNotes,
                            reason: rejectionReason 
                          });
                        }
                      }}
                      disabled={!rejectionReason.trim()}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      "Reject"
                    </Button>
                    <Button
                      variant="outline"
                      className="border-gray-300 text-gray-700 hover:bg-gray-50"
                      onClick={() => {
                        if (deletionReason.trim()) {
                          onUpdateStatus({ 
                            complaintId: complaint.id, 
                            status: 'Deleted', 
                            notes: statusNotes,
                            reason: deletionReason 
                          });
                        }
                      }}
                      disabled={!deletionReason.trim()}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      "Delete"
                    </Button>
                  </>
                )}
                
                {complaint.status === 'Assigned' && (
                  <Button
                    onClick={() => onUpdateStatus({ complaintId: complaint.id, status: 'Resolved', notes: statusNotes })}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    "Mark as Resolved"
                  </Button>
                )}
              </div>
              
              <div className="mt-3 space-y-3">
                <Textarea
                  placeholder="Notes for status update (optional)..."
                  value={statusNotes}
                  onChange={(e) => setStatusNotes(e.target.value)}
                  className="w-full"
                />
                
                {complaint.status === 'Reported' && (
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium mb-2 block text-red-700">"Rejection Reason" (Required for rejection)</Label>
                      <Textarea
                        placeholder="Please provide a reason for rejecting this complaint..."
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="w-full border-red-200 focus:border-red-500"
                        rows={3}
                      />
                      <p className="text-xs text-red-600 mt-1">
                        This reason will be visible to the citizen when they track their complaint.
                      </p>
                    </div>
                    
                    <div>
                      <Label className="text-sm font-medium mb-2 block text-gray-700">"Deletion Reason" (Required for deletion)</Label>
                      <Textarea
                        placeholder="Please provide a reason for deleting this complaint..."
                        value={deletionReason}
                        onChange={(e) => setDeletionReason(e.target.value)}
                        className="w-full border-gray-200 focus:border-gray-500"
                        rows={3}
                      />
                      <p className="text-xs text-gray-600 mt-1">
                        This reason will be visible to the citizen when they track their complaint.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Staff Assignment */}
          {complaint.status === 'Verified' && !complaint.assignedStaff && staff.length > 0 && (
            <div>
              <Label className="text-sm font-medium mb-3 block">"Assign Staff"</Label>
              
              <div className="space-y-3">
                <Select value={selectedStaff} onValueChange={setSelectedStaff}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select available staff" />
                  </SelectTrigger>
                  <SelectContent>
                    {staff.map((member) => (
                      <SelectItem key={member.id} value={member.id}>
                        <div className="flex items-center justify-between w-full">
                          <div>
                            <span className="font-medium">{member.name}</span>
                            <span className="text-sm text-muted-foreground ml-2">({member.specialization})</span>
                          </div>
                          <Badge variant="outline" className="ml-2">
                            {member.completedTasks} "Tasks" • ⭐{member.rating}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Textarea
                  placeholder="Assignment instructions and notes..."
                  value={assignmentNotes}
                  onChange={(e) => setAssignmentNotes(e.target.value)}
                  className="w-full"
                />
                
                <Button
                  onClick={() => {
                    if (selectedStaff && assignmentNotes.trim()) {
                      onAssignStaff({ 
                        complaintId: complaint.id, 
                        staffId: selectedStaff, 
                        notes: assignmentNotes 
                      });
                    }
                  }}
                  disabled={!selectedStaff || !assignmentNotes.trim()}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <UserCheck className="h-4 w-4 mr-2" />
                  "Assign and Lock Staff"
                </Button>
              </div>
            </div>
          )}

          {staff.length === 0 && complaint.status === 'Verified' && !complaint.assignedStaff && (
            <div className="text-center py-4 text-muted-foreground">
              <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>"No available staff members found"</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
