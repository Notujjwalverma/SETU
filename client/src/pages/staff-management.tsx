import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLanguage } from "@/hooks/use-language";
import { useAdmin } from "@/hooks/use-admin";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { 
  Users, 
  Plus, 
  Edit, 
  Trash2, 
  Mail, 
  Phone, 
  MapPin,
  Calendar,
  Download
} from "lucide-react";
import { format } from "date-fns";

interface Staff {
  id: string;
  name: string;
  email: string;
  phone?: string;
  department: string;
  role: string;
  assignedArea?: string;
  isActive: number;
  createdAt: string;
  updatedAt: string;
}

const staffSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().optional(),
  department: z.string().min(1, "Department is required"),
  role: z.string().min(1, "Role is required"),
  assignedArea: z.string().optional(),
});

type StaffFormData = z.infer<typeof staffSchema>;

export default function StaffManagement() {
  const { t } = useLanguage();
  const { user } = useAdmin();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);

  const { data: staffData, isLoading } = useQuery<{ staff: Staff[] }>({
    queryKey: ["/api/staff"],
  });

  const form = useForm<StaffFormData>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      department: "",
      role: "field_staff",
      assignedArea: "",
    },
  });

  const createStaffMutation = useMutation({
    mutationFn: async (data: StaffFormData) => {
      await apiRequest("/api/staff", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({
        title: "Success",
        description: "Staff member added successfully",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add staff member",
        variant: "destructive",
      });
    },
  });

  const updateStaffMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: StaffFormData }) => {
      await apiRequest(`/api/staff/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({
        title: "Success",
        description: "Staff member updated successfully",
      });
      setIsDialogOpen(false);
      setEditingStaff(null);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update staff member",
        variant: "destructive",
      });
    },
  });

  const deleteStaffMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest(`/api/staff/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/staff"] });
      toast({
        title: "Success",
        description: "Staff member deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete staff member",
        variant: "destructive",
      });
    },
  });

  const exportDailyDataMutation = useMutation({
    mutationFn: async (date: string) => {
      return await apiRequest(`/api/export/daily?date=${date}`);
    },
    onSuccess: (data: any) => {
      // Create CSV content
      const complaints = data.data.complaints;
      const csvHeaders = ["Complaint ID", "Title", "Category", "Status", "Address", "Created At"];
      const csvRows = complaints.map((c: any) => [
        c.complaintId,
        c.title,
        c.category,
        c.status,
        c.address,
        format(new Date(c.createdAt), 'dd/MM/yyyy HH:mm')
      ]);
      
      const csvContent = [
        csvHeaders.join(","),
        ...csvRows.map((row: any[]) => row.map(cell => `"${cell}"`).join(","))
      ].join("\n");
      
      // Download CSV
      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `complaints-${data.data.date}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export Complete",
        description: `Downloaded ${complaints.length} complaints for ${data.data.date}`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Export Failed",
        description: error.message || "Failed to export data",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: StaffFormData) => {
    if (editingStaff) {
      updateStaffMutation.mutate({ id: editingStaff.id, data });
    } else {
      createStaffMutation.mutate(data);
    }
  };

  const handleEdit = (staff: Staff) => {
    setEditingStaff(staff);
    form.reset({
      name: staff.name,
      email: staff.email,
      phone: staff.phone || "",
      department: staff.department,
      role: staff.role,
      assignedArea: staff.assignedArea || "",
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this staff member?")) {
      deleteStaffMutation.mutate(id);
    }
  };

  const handleExport = () => {
    const today = new Date().toISOString().split('T')[0];
    exportDailyDataMutation.mutate(today);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">{t("स्टाफ प्रबंधन")}</h1>
          <p className="text-muted-foreground">
            {t("कर्मचारियों का प्रबंधन करें और शिकायतें असाइन करें")}
          </p>
        </div>
        
        <div className="flex gap-3">
          <Button
            onClick={handleExport}
            variant="outline"
            disabled={exportDailyDataMutation.isPending}
            data-testid="button-export-data"
          >
            <Download className="h-4 w-4 mr-2" />
            {t("दैनिक रिपोर्ट निर्यात करें")}
          </Button>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingStaff(null);
                  form.reset();
                }}
                data-testid="button-add-staff"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t("स्टाफ जोड़ें")}
              </Button>
            </DialogTrigger>
            
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>
                  {editingStaff ? t("स्टाफ संपादित करें") : t("नया स्टाफ जोड़ें")}
                </DialogTitle>
                <DialogDescription>
                  {t("स्टाफ की जानकारी भरें")}
                </DialogDescription>
              </DialogHeader>
              
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("नाम")}</FormLabel>
                          <FormControl>
                            <Input placeholder={t("स्टाफ का नाम")} {...field} data-testid="input-staff-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("ईमेल")}</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="staff@jharkhand.gov.in" {...field} data-testid="input-staff-email" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("फोन")}</FormLabel>
                          <FormControl>
                            <Input placeholder="+91-XXXXXXXXXX" {...field} data-testid="input-staff-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="department"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("विभाग")}</FormLabel>
                          <FormControl>
                            <Input placeholder={t("विभाग का नाम")} {...field} data-testid="input-staff-department" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("पद")}</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-staff-role">
                                <SelectValue placeholder={t("पद चुनें")} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="field_staff">{t("फील्ड स्टाफ")}</SelectItem>
                              <SelectItem value="supervisor">{t("सुपरवाइजर")}</SelectItem>
                              <SelectItem value="engineer">{t("इंजीनियर")}</SelectItem>
                              <SelectItem value="manager">{t("मैनेजर")}</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="assignedArea"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t("असाइन्ड एरिया")}</FormLabel>
                          <FormControl>
                            <Input placeholder={t("जोन या क्षेत्र")} {...field} data-testid="input-staff-area" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                      data-testid="button-cancel"
                    >
                      {t("रद्द करें")}
                    </Button>
                    <Button
                      type="submit"
                      disabled={createStaffMutation.isPending || updateStaffMutation.isPending}
                      data-testid="button-save-staff"
                    >
                      {editingStaff ? t("अपडेट करें") : t("जोड़ें")}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Staff List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>{t("स्टाफ सूची")}</span>
          </CardTitle>
          <CardDescription>
            {staffData?.staff?.length || 0} {t("कुल स्टाफ सदस्य")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-muted-foreground">{t("लोड हो रहा है...")}</p>
            </div>
          ) : !staffData?.staff?.length ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">{t("कोई स्टाफ सदस्य नहीं मिला")}</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {staffData.staff.map((staff) => (
                <Card key={staff.id} className="hover:shadow-md transition-shadow" data-testid={`staff-card-${staff.id}`}>
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg" data-testid={`staff-name-${staff.id}`}>
                          {staff.name}
                        </h3>
                        <Badge className="text-xs">
                          {staff.role === "field_staff" ? t("फील्ड स्टाफ") :
                           staff.role === "supervisor" ? t("सुपरवाइजर") :
                           staff.role === "engineer" ? t("इंजीनियर") :
                           staff.role === "manager" ? t("मैनेजर") : staff.role}
                        </Badge>
                      </div>
                      
                      <div className="flex space-x-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleEdit(staff)}
                          data-testid={`button-edit-${staff.id}`}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(staff.id)}
                          data-testid={`button-delete-${staff.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-2">
                        <Mail className="h-3 w-3" />
                        <span className="truncate">{staff.email}</span>
                      </div>
                      
                      {staff.phone && (
                        <div className="flex items-center space-x-2">
                          <Phone className="h-3 w-3" />
                          <span>{staff.phone}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-3 w-3" />
                        <span>{staff.department}</span>
                      </div>
                      
                      {staff.assignedArea && (
                        <div className="flex items-center space-x-2">
                          <MapPin className="h-3 w-3" />
                          <span>{staff.assignedArea}</span>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}