import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/hooks/use-language";
import { useAdmin } from "@/hooks/use-admin";
import { useToast } from "@/hooks/use-toast";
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
  Users,
  UserPlus,
  Search,
  Filter,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Star,
  MapPin,
  Phone,
  Mail,
  Briefcase,
  CheckCircle,
  XCircle,
  AlertCircle,
  TrendingUp,
  Calendar,
  Activity,
  BarChart3,
  LogOut,
  Home
} from "lucide-react";
import { format } from "date-fns";
import { useLocation } from "wouter";

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  specialization: string;
  role: string;
  assignedArea?: string;
  isActive: boolean;
  isLocked: boolean;
  currentAssignmentId?: string;
  completedTasks: number;
  rating: number;
  lastActiveAt?: string;
  createdAt: string;
  currentAssignment?: {
    id: string;
    complaintId: string;
    complaintTitle: string;
    assignedAt: string;
  };
}

interface NewStaff {
  name: string;
  email: string;
  phone: string;
  department: string;
  specialization: string;
  role: string;
  assignedArea: string;
}

export default function AdminStaff() {
  const { t } = useLanguage();
  const { user, logout } = useAdmin();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDepartment, setFilterDepartment] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  
  const [newStaff, setNewStaff] = useState<NewStaff>({
    name: '',
    email: '',
    phone: '',
    department: '',
    specialization: '',
    role: 'field_staff',
    assignedArea: ''
  });

  // Fetch staff members
  const { data: staff, isLoading } = useQuery<StaffMember[]>({
    queryKey: ['/api/admin/staff'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/admin/staff');
      return response.json();
    },
  });

  // Add new staff mutation
  const addStaffMutation = useMutation({
    mutationFn: async (staffData: NewStaff) => {
      const response = await apiRequest('POST', '/api/admin/staff', staffData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/staff'] });
      setShowAddDialog(false);
      setNewStaff({
        name: '',
        email: '',
        phone: '',
        department: '',
        specialization: '',
        role: 'field_staff',
        assignedArea: ''
      });
      toast({
        title: t("स्टाफ जोड़ा गया"),
        description: t("नया स्टाफ सदस्य सफलतापूर्वक जोड़ा गया"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("त्रुटि"),
        description: error.message || t("स्टाफ जोड़ने में असफल"),
        variant: "destructive",
      });
    },
  });

  // Update staff mutation
  const updateStaffMutation = useMutation({
    mutationFn: async ({ staffId, data }: { staffId: string; data: Partial<StaffMember> }) => {
      const response = await apiRequest('PUT', `/api/admin/staff/${staffId}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/staff'] });
      toast({
        title: t("अपडेट हुआ"),
        description: t("स्टाफ जानकारी अपडेट की गई"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("अपडेट असफल"),
        description: error.message || t("स्टाफ अपडेट करने में असफल"),
        variant: "destructive",
      });
    },
  });

  // Toggle staff lock/unlock
  const toggleLockMutation = useMutation({
    mutationFn: async ({ staffId, isLocked }: { staffId: string; isLocked: boolean }) => {
      const response = await apiRequest('POST', `/api/admin/staff/${staffId}/toggle-lock`, { isLocked: !isLocked });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/staff'] });
      toast({
        title: t("स्टेटस बदला गया"),
        description: t("स्टाफ का लॉक स्टेटस अपडेट किया गया"),
      });
    },
    onError: (error: any) => {
      toast({
        title: t("त्रुटि"),
        description: error.message || t("स्टेटस बदलने में असफल"),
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
        title: t("लॉगआउट असफल"),
        description: t("लॉगआउट करने में असफल"),
        variant: "destructive",
      });
    }
  };

  // Filter staff
  const filteredStaff = staff?.filter(member => {
    const matchesSearch = member.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         member.specialization.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = filterDepartment === 'all' || member.department === filterDepartment;
    const matchesStatus = filterStatus === 'all' || 
                         (filterStatus === 'active' && member.isActive) ||
                         (filterStatus === 'inactive' && !member.isActive) ||
                         (filterStatus === 'locked' && member.isLocked) ||
                         (filterStatus === 'available' && !member.isLocked);
    
    return matchesSearch && matchesDepartment && matchesStatus;
  }) || [];

  // Get unique departments for filter
  const departments = [...new Set(staff?.map(s => s.department) || [])];

  const getStatusColor = (member: StaffMember) => {
    if (!member.isActive) return 'bg-gray-100 text-gray-800';
    if (member.isLocked) return 'bg-red-100 text-red-800';
    return 'bg-green-100 text-green-800';
  };

  const getStatusText = (member: StaffMember) => {
    if (!member.isActive) return t("निष्क्रिय");
    if (member.isLocked) return t("लॉक किया गया");
    return t("उपलब्ध");
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center shadow-lg">
                <Users className="h-6 w-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  SETU - {t("स्टाफ प्रबंधन")}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {t("स्वागत है")}, {user?.name || user?.username}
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
                <span>"Main Website"</span>
              </Button>
              
              <Button
                onClick={() => setLocation("/admin")}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <BarChart3 className="h-4 w-4" />
                <span>"Dashboard"</span>
              </Button>
              
              <Button
                onClick={handleLogout}
                variant="outline"
                className="flex items-center space-x-2"
              >
                <LogOut className="h-4 w-4" />
                <span>"Logout"</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              "Staff Management Center"
            </h1>
            <p className="text-muted-foreground">
              {t("कर्मचारियों का प्रबंधन करें, असाइनमेंट ट्रैक करें और प्रदर्शन मॉनिटर करें")}
            </p>
          </div>
          
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700">
                <UserPlus className="mr-2 h-4 w-4" />
                "Add New Staff"
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{t("नया स्टाफ सदस्य जोड़ें")}</DialogTitle>
              </DialogHeader>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <Label htmlFor="name">"Name" *</Label>
                  <Input
                    id="name"
                    value={newStaff.name}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, name: e.target.value }))}
                    placeholder={t("कर्मचारी का पूरा नाम")}
                  />
                </div>
                
                <div>
                  <Label htmlFor="email">"Email" *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newStaff.email}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="email@example.com"
                  />
                </div>
                
                <div>
                  <Label htmlFor="phone">{t("फोन नंबर")}</Label>
                  <Input
                    id="phone"
                    value={newStaff.phone}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+91 98765 43210"
                  />
                </div>
                
                <div>
                  <Label htmlFor="department">"Department" *</Label>
                  <Input
                    id="department"
                    value={newStaff.department}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, department: e.target.value }))}
                    placeholder={t("जैसे: सफाई विभाग, सड़क विभाग")}
                  />
                </div>
                
                <div>
                  <Label htmlFor="specialization">"Specialization" *</Label>
                  <Input
                    id="specialization"
                    value={newStaff.specialization}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, specialization: e.target.value }))}
                    placeholder={t("जैसे: सड़क मरम्मत, नल का काम")}
                  />
                </div>
                
                <div>
                  <Label htmlFor="role">"Role"</Label>
                  <Select value={newStaff.role} onValueChange={(value) => setNewStaff(prev => ({ ...prev, role: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="field_staff">"Field Staff"</SelectItem>
                      <SelectItem value="supervisor">"Supervisor"</SelectItem>
                      <SelectItem value="specialist">{t("विशेषज्ञ")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="area">{t("असाइन क्षेत्र")}</Label>
                  <Input
                    id="area"
                    value={newStaff.assignedArea}
                    onChange={(e) => setNewStaff(prev => ({ ...prev, assignedArea: e.target.value }))}
                    placeholder={t("जैसे: सेक्टर 1, डाउनटाउन, उत्तरी क्षेत्र")}
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 mt-6">
                <Button 
                  variant="outline" 
                  onClick={() => setShowAddDialog(false)}
                >
                  "Cancel"
                </Button>
                <Button 
                  onClick={() => addStaffMutation.mutate(newStaff)}
                  disabled={!newStaff.name || !newStaff.email || !newStaff.department || !newStaff.specialization || addStaffMutation.isPending}
                >
                  {addStaffMutation.isPending ? t("जोड़ा जा रहा है...") : t("स्टाफ जोड़ें")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">"Total Staff"</p>
                  <p className="text-2xl font-bold text-blue-600">{staff?.length || 0}</p>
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
                  <p className="text-sm text-muted-foreground">"Available"</p>
                  <p className="text-2xl font-bold text-green-600">
                    {staff?.filter(s => s.isActive && !s.isLocked).length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-lg">
                  <Lock className="h-6 w-6 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">{t("असाइन्ड")}</p>
                  <p className="text-2xl font-bold text-red-600">
                    {staff?.filter(s => s.isLocked).length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-lg transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="p-3 bg-yellow-100 dark:bg-yellow-900/20 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm text-muted-foreground">{t("औसत रेटिंग")}</p>
                  <p className="text-2xl font-bold text-yellow-600">
                    ⭐ {staff?.length ? (staff.reduce((acc, s) => acc + s.rating, 0) / staff.length).toFixed(1) : '0.0'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="search">{t("खोजें")}</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder={t("नाम, ईमेल या विशेषज्ञता...")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              
              <div>
                <Label>"Filter Department"</Label>
                <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">"All Departments"</SelectItem>
                    {departments.map(dept => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label>"Status Filter"</Label>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">"All Status"</SelectItem>
                    <SelectItem value="active">"Active"</SelectItem>
                    <SelectItem value="inactive">"Inactive"</SelectItem>
                    <SelectItem value="available">"Available"</SelectItem>
                    <SelectItem value="locked">{t("असाइन्ड")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-end">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    setSearchTerm('');
                    setFilterDepartment('all');
                    setFilterStatus('all');
                  }}
                >
                  <Filter className="mr-2 h-4 w-4" />
                  {t("फ़िल्टर साफ़ करें")}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Staff List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="mr-2 h-5 w-5" />
              {t("स्टाफ सदस्य")} ({filteredStaff.length})
            </CardTitle>
            <CardDescription>
              {t("सभी स्टाफ सदस्यों की सूची और उनकी वर्तमान स्थिति")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="mt-2 text-muted-foreground">"Loading..."</p>
              </div>
            ) : filteredStaff.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>"No staff members found"</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredStaff.map((member) => (
                  <Card key={member.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      {/* Staff Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <Users className="h-6 w-6 text-blue-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg">{member.name}</h3>
                            <p className="text-sm text-muted-foreground">{member.specialization}</p>
                          </div>
                        </div>
                        <Badge className={getStatusColor(member)}>
                          {getStatusText(member)}
                        </Badge>
                      </div>

                      {/* Staff Details */}
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Mail className="h-4 w-4 mr-2" />
                          <span>{member.email}</span>
                        </div>
                        {member.phone && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            <Phone className="h-4 w-4 mr-2" />
                            <span>{member.phone}</span>
                          </div>
                        )}
                        <div className="flex items-center text-sm text-muted-foreground">
                          <Briefcase className="h-4 w-4 mr-2" />
                          <span>{member.department}</span>
                        </div>
                        {member.assignedArea && (
                          <div className="flex items-center text-sm text-muted-foreground">
                            <MapPin className="h-4 w-4 mr-2" />
                            <span>{member.assignedArea}</span>
                          </div>
                        )}
                      </div>

                      {/* Performance Stats */}
                      <div className="grid grid-cols-2 gap-4 mb-4 p-3 bg-muted rounded-lg">
                        <div className="text-center">
                          <p className="text-lg font-bold text-blue-600">{member.completedTasks}</p>
                          <p className="text-xs text-muted-foreground">"Completed Tasks"</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-yellow-600">⭐ {member.rating.toFixed(1)}</p>
                          <p className="text-xs text-muted-foreground">"Rating"</p>
                        </div>
                      </div>

                      {/* Current Assignment */}
                      {member.currentAssignment && (
                        <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg mb-4">
                          <p className="text-sm font-medium text-yellow-800 dark:text-yellow-600 mb-1">
                            "Current Assignment"
                          </p>
                          <p className="text-sm text-yellow-700 dark:text-yellow-500">
                            {member.currentAssignment.complaintTitle}
                          </p>
                          <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
                            {t("असाइन किया गया")}: {format(new Date(member.currentAssignment.assignedAt), 'dd MMM yyyy')}
                          </p>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => setSelectedStaff(member)}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          "Edit"
                        </Button>
                        
                        <Button
                          variant={member.isLocked ? "destructive" : "default"}
                          size="sm"
                          onClick={() => toggleLockMutation.mutate({ staffId: member.id, isLocked: member.isLocked })}
                          disabled={toggleLockMutation.isPending}
                        >
                          {member.isLocked ? (
                            <Unlock className="h-4 w-4" />
                          ) : (
                            <Lock className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}