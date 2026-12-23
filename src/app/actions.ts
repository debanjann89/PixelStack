'use server';

import { supabase } from '@/lib/supabase';
import {
  ContactFormSchema,
  ConsultationSchema,
  ContactFormInput,
  ConsultationInput
} from './schemas';
import { sendLeadNotification, sendClientConfirmation } from '@/lib/mailer';
import {
  MAX_HTML_BYTES,
  downloadAndSaveRemoteImage,
  isSafePublicUrl,
  normalizeUrlInput,
  readResponseWithLimit,
} from '@/lib/localUploads';

// Static Portfolio Projects (used by public portfolio page)
const PORTFOLIO_PROJECTS = [
  {
    id: 'bistro',
    title: 'The Riviera Bistro',
    category: 'Restaurants',
    overview: 'A premium ordering & booking website designed for a fine dining restaurant group. Highlights custom reservations, high-fidelity gallery layout, and full responsiveness.',
    desc: 'The restaurant was losing over 30% of its reservations due to a slow, confusing third-party scheduling widget. We designed a clean, immersive visual experience and custom seat booking API flow.',
    tech: ['Next.js 15', 'Framer Motion', 'Tailwind CSS', 'PostCSS'],
    goals: [
      'Build trust through premium photography showcases.',
      'Reduce seat reservation friction to under 3 steps.',
      'Optimize page speed for mobile customers on slow connections.'
    ],
    results: [
      '+135% Increase in online bookings in 30 days.',
      'Average load time decreased from 4.8s to 0.4s.',
      'Saved estimated ₹12,000/month in booking system fees.'
    ],
    duration: '2 Weeks',
    bgGradient: 'from-amber-600/10 to-orange-700/20'
  },
  {
    id: 'legal',
    title: 'Jenkins Legal Associates',
    category: 'Law Firms',
    overview: 'An authoritative web presence built for high-value corporate litigation clients. Features consultation funnels, clean typography, and search index optimization.',
    desc: 'Jenkins Law wanted to attract corporate compliance accounts. We built an enterprise-level site projecting absolute authority, featuring secure booking funnels and structured profile matrixes.',
    tech: ['Next.js 15', 'TypeScript', 'React Hook Form', 'Zod'],
    goals: [
      'Project corporate authority and professionalism.',
      'Securely gather consultation details through validated forms.',
      'Ensure high indexability for local search keywords.'
    ],
    results: [
      '+85% Increase in corporate consultation inquiries.',
      'Perfect 100/100 Lighthouse SEO and Best Practices scores.',
      'Ranked #1 locally for compliance search terms within 4 weeks.'
    ],
    duration: '3 Weeks',
    bgGradient: 'from-emerald-600/10 to-teal-800/20'
  },
  {
    id: 'dental',
    title: 'Apex Dental Care',
    category: 'Dental Clinics',
    overview: 'A modern clinic portal allowing patients to schedule treatments, read verified credentials, and check patient feedback.',
    desc: 'Apex Dental needed to automate booking, reduce front-desk phone overload, and build digital trust. We designed a welcoming, light-themed responsive patient portal.',
    tech: ['Next.js 15', 'Tailwind CSS', 'Lucide React'],
    goals: [
      'Design clean layouts that resolve medical anxiety.',
      'Implement direct appointment booking structures.',
      'Showcase customer reviews and treatment pricing grids.'
    ],
    results: [
      '250+ Appointments booked online in month one.',
      'Reduced front-desk booking inquiries by 45%.',
      'Optimized layout flows for mobile-first patient browsing.'
    ],
    duration: '2.5 Weeks',
    bgGradient: 'from-emerald-500/10 to-teal-700/20'
  },
  {
    id: 'resort',
    title: 'Grand Palace Resorts',
    category: 'Hotels',
    overview: 'An immersive visual showcase website for a luxury resort chain driving direct bookings and bypassing travel agent fees.',
    desc: 'The client was paying up to 18% in commissions to online travel platforms. We created a high-fidelity media-rich website that features immersive rooms previewing and direct booking redirects.',
    tech: ['Next.js 15', 'Framer Motion', 'PostCSS'],
    goals: [
      'Develop high-fidelity visual displays for luxury suites.',
      'Bypass third-party commission models through direct calls-to-action.',
      'Support multi-language translation paths.'
    ],
    results: [
      '+40% Growth in direct bookings in 60 days.',
      'Bypassed travel portal commissions, saving ₹45,000+ monthly.',
      'Perfect media load speeds and optimized image assets.'
    ],
    duration: '3 Weeks',
    bgGradient: 'from-primary/10 to-secondary/20'
  },
  {
    id: 'devtech',
    title: 'DevTech Solutions',
    category: 'Businesses',
    overview: 'A premium, modern SaaS-level homepage designed to showcase software products and generate enterprise leads.',
    desc: 'DevTech Solutions required a modern B2B website to support their enterprise sales team. We built a beautiful landing page with interactive product mockups and validated contact fields.',
    tech: ['Next.js 15', 'TypeScript', 'Tailwind CSS', 'Zod'],
    goals: [
      'Align design aesthetics with next-gen technology startups.',
      'Convert enterprise traffic through targeted contact funnels.',
      'Display product features through mock interactive grids.'
    ],
    results: [
      '4.9/5 Rating from company board of directors.',
      'Sub-500ms global node rendering response times.',
      '+110% Growth in newsletter opt-ins and demo requests.'
    ],
    duration: '2 Weeks',
    bgGradient: 'from-teal-600/10 to-emerald-800/20'
  }
];

// Helper to parse budget to numerical value for analytics
function getBudgetValue(range: string): number {
  if (!range) return 50000;
  if (range.includes('Under')) return 25000;
  if (range.includes('50,000') && range.includes('80,000')) return 65000;
  if (range.includes('80,000') && range.includes('1,20,000')) return 100000;
  if (range.includes('1,20,000') && range.includes('2,00,000')) return 160000;
  if (range.includes('2,00,000')) return 250000;
  // Parse generic number if it exists
  const parsed = parseInt(range.replace(/[^0-9]/g, ''), 10);
  return isNaN(parsed) ? 50000 : parsed;
}

// 1. Fetch Static Portfolio Projects
export async function getProjects() {
  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .select('*')
      .order('created_at', { ascending: true });

    if (error) throw error;
    if (data && data.length > 0) {
      return data.map((item: any) => ({
        id: item.id,
        title: item.title,
        category: item.category,
        overview: item.overview,
        desc: item.description, // Map description to desc
        tech: item.tech || [],
        goals: item.goals || [],
        results: item.results || [],
        duration: item.duration,
        bgGradient: item.bg_gradient, // Map bg_gradient to bgGradient
        image_url: item.image_url,
        video_url: item.video_url,
        images: item.images || [],
        project_url: item.project_url
      }));
    }
    return PORTFOLIO_PROJECTS;
  } catch (err: any) {
    console.error('Error getting database projects, falling back to static:', err);
    return PORTFOLIO_PROJECTS;
  }
}

// 2. Submit Contact Form
export async function submitContactForm(prevState: any, formData: ContactFormInput) {
  const result = ContactFormSchema.safeParse(formData);
  
  if (!result.success) {
    return {
      success: false,
      errors: result.error.flatten().fieldErrors,
      message: 'Invalid input. Please correct the fields.',
    };
  }

  const data = result.data;

  try {
    // 1. Insert into messages table
    try {
      const { error: msgError } = await supabase
        .from('messages')
        .insert({
          name: data.name,
          email: data.email,
          phone: data.phone,
          business_name: data.businessName,
          project_type: data.projectType,
          budget_range: data.budgetRange,
          message: data.message
        });

      if (msgError) console.error('Supabase messages insert error:', msgError);
    } catch (msgCatch) {
      console.error('Supabase messages insert exception:', msgCatch);
    }

    // 2. Insert into leads table
    try {
      const { error: leadError } = await supabase
        .from('leads')
        .insert({
          name: data.name,
          business_name: data.businessName,
          phone: data.phone,
          email: data.email,
          project_type: data.projectType,
          budget_range: data.budgetRange,
          status: 'new',
          notes: `Submitted contact form message: "${data.message.substring(0, 100)}..."`
        });

      if (leadError) console.error('Supabase leads insert error:', leadError);
    } catch (leadCatch) {
      console.error('Supabase leads insert exception:', leadCatch);
    }

    // 3. Send email notifications via Gmail SMTP (Team alert + Client confirmation)
    try {
      await Promise.allSettled([
        sendLeadNotification({
          name: data.name,
          email: data.email,
          phone: data.phone,
          businessName: data.businessName,
          projectType: data.projectType,
          budgetRange: data.budgetRange,
          message: data.message,
        }),
        sendClientConfirmation({
          name: data.name,
          email: data.email,
          phone: data.phone,
          businessName: data.businessName,
          projectType: data.projectType,
          budgetRange: data.budgetRange,
          message: data.message,
        }),
      ]);
    } catch (mailErr) {
      console.error('Email dispatch exception:', mailErr);
    }

    return {
      success: true,
      message: 'Thank you! Your message has been sent. We will get back to you within 24 hours.',
    };
  } catch (err: any) {
    console.error('Error submitting contact form:', err);
    return {
      success: false,
      message: err.message || 'Server error. Failed to save submission.',
    };
  }
}

// 3. Book Consultation
export async function bookConsultation(prevState: any, formData: ConsultationInput) {
  const result = ConsultationSchema.safeParse(formData);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.flatten().fieldErrors,
      message: 'Invalid input. Please correct the fields.',
    };
  }

  const data = result.data;

  try {
    // 1. Insert into consultations table
    try {
      const { error: consError } = await supabase
        .from('consultations')
        .insert({
          client_name: data.clientName,
          email: data.email,
          phone: data.phone,
          date: data.date,
          project_type: data.projectType
        });

      if (consError) console.error('Supabase consultations error:', consError);
    } catch (consCatch) {
      console.error('Supabase consultations exception:', consCatch);
    }

    // 2. Insert into leads table
    try {
      const { error: leadError } = await supabase
        .from('leads')
        .insert({
          name: data.clientName,
          business_name: 'Individual / TBD',
          phone: data.phone,
          email: data.email,
          project_type: data.projectType,
          budget_range: '₹50,000 - ₹80,000',
          status: 'new',
          notes: `Booked free consultation for date: ${data.date}.`
        });

      if (leadError) console.error('Supabase leads error:', leadError);
    } catch (leadCatch) {
      console.error('Supabase leads exception:', leadCatch);
    }

    // 3. Send email notification to team
    try {
      await sendLeadNotification({
        name: data.clientName,
        email: data.email,
        phone: data.phone,
        businessName: 'Consultation Request',
        projectType: data.projectType,
        message: `Booked Free Consultation for Scheduled Date: ${data.date}`,
      });
    } catch (mailErr) {
      console.error('Mailer error in bookConsultation:', mailErr);
    }

    return {
      success: true,
      message: 'Consultation successfully scheduled! We will contact you to confirm the timing.',
    };
  } catch (err: any) {
    console.error('Error booking consultation:', err);
    return {
      success: false,
      message: err.message || 'Server error. Failed to book consultation.',
    };
  }
}

// 4. Update Lead Status
export async function updateLeadStatus(leadId: string, status: string, notes: string) {
  try {
    const { error } = await supabase
      .from('leads')
      .update({ status, notes })
      .eq('id', leadId);

    if (error) throw error;
    return { success: true, message: 'Lead updated successfully.' };
  } catch (err: any) {
    console.error('Error updating lead status:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// 5. Fetch Dashboard Data (Overview + Tables)
export async function getDashboardData() {
  try {
    // Fetch leads
    const { data: leads, error: leadsErr } = await supabase
      .from('leads')
      .select('*')
      .order('created_at', { ascending: false });

    if (leadsErr) throw leadsErr;

    // Fetch messages (submissions)
    const { data: messages, error: msgsErr } = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (msgsErr) throw msgsErr;

    // Fetch consultations
    const { data: consultations, error: consErr } = await supabase
      .from('consultations')
      .select('*')
      .order('created_at', { ascending: false });

    if (consErr) throw consErr;

    // Fetch client projects
    const { data: clientProjects, error: projErr } = await supabase
      .from('projects')
      .select('*, clients(name, business_name)')
      .order('created_at', { ascending: false });

    if (projErr) throw projErr;

    // Fetch invoices
    const { data: invoices, error: invErr } = await supabase
      .from('invoices')
      .select('*, clients(name, business_name)')
      .order('created_at', { ascending: false });

    if (invErr) throw invErr;

    // Map leads to frontend types
    const mappedLeads = (leads || []).map((l: any) => ({
      id: l.id,
      leadName: l.name,
      businessName: l.business_name || '',
      phone: l.phone || '',
      email: l.email || '',
      projectType: l.project_type || '',
      budgetRange: l.budget_range || '',
      status: l.status || 'new',
      notes: l.notes || '',
      createdAt: l.created_at
    }));

    // Map messages to submissions
    const mappedSubmissions = (messages || []).map((m: any) => ({
      id: m.id,
      name: m.name,
      email: m.email || '',
      phone: m.phone || '',
      businessName: m.business_name || '',
      message: m.message || '',
      projectType: m.project_type || '',
      budgetRange: m.budget_range || '',
      createdAt: m.created_at
    }));

    // Map consultations
    const mappedConsultations = (consultations || []).map((c: any) => ({
      id: c.id,
      clientName: c.client_name,
      email: c.email || '',
      phone: c.phone || '',
      date: c.date,
      projectType: c.project_type || '',
      createdAt: c.created_at
    }));

    const totalLeads = mappedLeads.length;
    const newLeads = mappedLeads.filter((l) => l.status === 'new').length;
    const contactedLeads = mappedLeads.filter((l) => l.status === 'contacted').length;
    const proposalLeads = mappedLeads.filter((l) => l.status === 'proposal').length;
    const wonLeads = mappedLeads.filter((l) => l.status === 'won').length;
    const lostLeads = mappedLeads.filter((l) => l.status === 'lost').length;

    const winRate = totalLeads > 0 ? Math.round((wonLeads / (wonLeads + lostLeads || 1)) * 100) : 0;
    
    const wonRevenue = mappedLeads
      .filter((l) => l.status === 'won')
      .reduce((sum, l) => sum + getBudgetValue(l.budgetRange), 0);

    const pipelineRevenue = mappedLeads
      .filter((l) => l.status !== 'won' && l.status !== 'lost')
      .reduce((sum, l) => sum + getBudgetValue(l.budgetRange), 0);

    return {
      stats: {
        totalLeads,
        newLeads,
        contactedLeads,
        proposalLeads,
        wonLeads,
        lostLeads,
        winRate,
        wonRevenue,
        pipelineRevenue,
      },
      leads: mappedLeads,
      submissions: mappedSubmissions,
      consultations: mappedConsultations,
      projects: clientProjects || [],
      invoices: invoices || []
    };
  } catch (err: any) {
    console.error('Error fetching dashboard stats from Supabase:', err);
    return {
      stats: {
        totalLeads: 0,
        newLeads: 0,
        contactedLeads: 0,
        proposalLeads: 0,
        wonLeads: 0,
        lostLeads: 0,
        winRate: 0,
        wonRevenue: 0,
        pipelineRevenue: 0,
      },
      leads: [],
      submissions: [],
      consultations: [],
      projects: [],
      invoices: []
    };
  }
}

// Leads CRUD
export async function addLead(leadData: any) {
  try {
    const { data, error } = await supabase
      .from('leads')
      .insert({
        name: leadData.leadName,
        business_name: leadData.businessName,
        phone: leadData.phone,
        email: leadData.email,
        project_type: leadData.projectType,
        budget_range: leadData.budgetRange,
        status: leadData.status || 'new',
        notes: leadData.notes || ''
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, lead: data };
  } catch (err: any) {
    console.error('Error adding lead:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function updateLead(leadId: string, updatedData: any) {
  try {
    const { error } = await supabase
      .from('leads')
      .update({
        name: updatedData.leadName,
        business_name: updatedData.businessName,
        phone: updatedData.phone,
        email: updatedData.email,
        project_type: updatedData.projectType,
        budget_range: updatedData.budgetRange,
        status: updatedData.status,
        notes: updatedData.notes
      })
      .eq('id', leadId);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating lead:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function deleteLead(leadId: string) {
  try {
    const { error } = await supabase.from('leads').delete().eq('id', leadId);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting lead:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// Messages CRUD
export async function addSubmission(subData: any) {
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        name: subData.name,
        email: subData.email,
        phone: subData.phone,
        business_name: subData.businessName,
        project_type: subData.projectType || '',
        budget_range: subData.budgetRange || '',
        message: subData.message || ''
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, submission: data };
  } catch (err: any) {
    console.error('Error adding message:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function updateSubmission(submissionId: string, updatedData: any) {
  try {
    const { error } = await supabase
      .from('messages')
      .update({
        name: updatedData.name,
        email: updatedData.email,
        phone: updatedData.phone,
        business_name: updatedData.businessName,
        project_type: updatedData.projectType || '',
        budget_range: updatedData.budgetRange || '',
        message: updatedData.message || ''
      })
      .eq('id', submissionId);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating message:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function deleteSubmission(submissionId: string) {
  try {
    const { error } = await supabase.from('messages').delete().eq('id', submissionId);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting message:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// Consultations CRUD
export async function addConsultation(consData: any) {
  try {
    const { data, error } = await supabase
      .from('consultations')
      .insert({
        client_name: consData.clientName,
        email: consData.email,
        phone: consData.phone,
        date: consData.date,
        project_type: consData.projectType
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, consultation: data };
  } catch (err: any) {
    console.error('Error adding consultation:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function updateConsultation(consId: string, updatedData: any) {
  try {
    const { error } = await supabase
      .from('consultations')
      .update({
        client_name: updatedData.clientName,
        email: updatedData.email,
        phone: updatedData.phone,
        date: updatedData.date,
        project_type: updatedData.projectType
      })
      .eq('id', consId);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating consultation:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function deleteConsultation(consId: string) {
  try {
    const { error } = await supabase.from('consultations').delete().eq('id', consId);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting consultation:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// ==============================================
// D&B Digitals Agency Client Management CRUD Actions
// ==============================================

// 1. Clients Table Actions
export async function getClients() {
  try {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err: any) {
    console.error('Error getting clients:', err);
    return [];
  }
}

export async function addClient(client: any) {
  try {
    const { data, error } = await supabase
      .from('clients')
      .insert({
        name: client.name,
        business_name: client.business_name || '',
        industry: client.industry || '',
        phone: client.phone || '',
        email: client.email || '',
        project_type: client.project_type || '',
        project_description: client.project_description || '',
        selected_package: client.selected_package || '',
        project_cost: client.project_cost ? Number(client.project_cost) : 0,
        timeline: client.timeline || '',
        address: client.address || '',
        notes: client.notes || '',
        status: client.status || 'Lead'
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, client: data };
  } catch (err: any) {
    console.error('Error adding client:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function updateClient(id: string, client: any) {
  try {
    const { error } = await supabase
      .from('clients')
      .update({
        name: client.name,
        business_name: client.business_name,
        industry: client.industry,
        phone: client.phone,
        email: client.email,
        project_type: client.project_type,
        project_description: client.project_description,
        selected_package: client.selected_package,
        project_cost: client.project_cost ? Number(client.project_cost) : 0,
        timeline: client.timeline,
        address: client.address,
        notes: client.notes,
        status: client.status
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating client:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function deleteClient(id: string) {
  try {
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting client:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// 2. Client Projects Table Actions
export async function getClientProjects() {
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*, clients(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err: any) {
    console.error('Error getting client projects:', err);
    return [];
  }
}

export async function addClientProject(project: any) {
  try {
    const { data, error } = await supabase
      .from('projects')
      .insert({
        client_id: project.client_id,
        title: project.title,
        description: project.description || '',
        selected_package: project.selected_package || '',
        cost: project.cost ? Number(project.cost) : 0,
        timeline: project.timeline || '',
        status: project.status || 'Project Started'
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, project: data };
  } catch (err: any) {
    console.error('Error adding client project:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function updateClientProject(id: string, project: any) {
  try {
    const { error } = await supabase
      .from('projects')
      .update({
        client_id: project.client_id,
        title: project.title,
        description: project.description,
        selected_package: project.selected_package,
        cost: project.cost ? Number(project.cost) : 0,
        timeline: project.timeline,
        status: project.status
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating client project:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function deleteClientProject(id: string) {
  try {
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting client project:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// 3. Invoices Table Actions
export async function getInvoices() {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .select('*, clients(*), projects(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err: any) {
    console.error('Error getting invoices:', err);
    return [];
  }
}

export async function addInvoice(invoice: any) {
  try {
    const { data, error } = await supabase
      .from('invoices')
      .insert({
        invoice_number: invoice.invoice_number,
        client_id: invoice.client_id,
        project_id: invoice.project_id || null,
        issue_date: invoice.issue_date,
        due_date: invoice.due_date,
        package_selected: invoice.package_selected || '',
        services_breakdown: invoice.services_breakdown || [],
        amount: invoice.amount ? Number(invoice.amount) : 0,
        total_amount: invoice.total_amount ? Number(invoice.total_amount) : 0,
        payment_instructions: invoice.payment_instructions || '',
        status: invoice.status || 'Pending'
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, invoice: data };
  } catch (err: any) {
    console.error('Error adding invoice:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function updateInvoice(id: string, invoice: any) {
  try {
    const { error } = await supabase
      .from('invoices')
      .update({
        invoice_number: invoice.invoice_number,
        client_id: invoice.client_id,
        project_id: invoice.project_id || null,
        issue_date: invoice.issue_date,
        due_date: invoice.due_date,
        package_selected: invoice.package_selected,
        services_breakdown: invoice.services_breakdown || [],
        amount: invoice.amount ? Number(invoice.amount) : 0,
        total_amount: invoice.total_amount ? Number(invoice.total_amount) : 0,
        payment_instructions: invoice.payment_instructions,
        status: invoice.status
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating invoice:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function deleteInvoice(id: string) {
  try {
    const { error } = await supabase.from('invoices').delete().eq('id', id);
    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting invoice:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// 4. Document History Actions
export async function getDocumentHistory() {
  try {
    const { data, error } = await supabase
      .from('document_history')
      .select('*, clients(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err: any) {
    console.error('Error getting document history:', err);
    return [];
  }
}

export async function logDocumentGeneration(clientId: string | null, docType: string, name: string, metadata: any = {}) {
  try {
    const { data, error } = await supabase
      .from('document_history')
      .insert({
        client_id: clientId,
        doc_type: docType,
        name: name,
        metadata: metadata
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, log: data };
  } catch (err: any) {
    console.error('Error logging document generation:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// 5. Portfolio Items Actions
export async function getPortfolioItems() {
  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err: any) {
    console.error('Error getting portfolio items:', err);
    return [];
  }
}

export async function addPortfolioItem(item: any) {
  try {
    const { data, error } = await supabase
      .from('portfolio_items')
      .insert({
        title: item.title,
        category: item.category,
        overview: item.overview || '',
        description: item.description || '',
        tech: item.tech || [],
        goals: item.goals || [],
        results: item.results || [],
        duration: item.duration || '',
        bg_gradient: item.bg_gradient || 'from-primary/10 to-secondary/20',
        image_url: item.image_url || '',
        video_url: item.video_url || '',
        images: item.images || [],
        project_url: item.project_url || ''
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, item: data };
  } catch (err: any) {
    console.error('Error adding portfolio item:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function updatePortfolioItem(id: string, item: any) {
  try {
    const { error } = await supabase
      .from('portfolio_items')
      .update({
        title: item.title,
        category: item.category,
        overview: item.overview,
        description: item.description,
        tech: item.tech,
        goals: item.goals,
        results: item.results,
        duration: item.duration,
        bg_gradient: item.bg_gradient,
        image_url: item.image_url,
        video_url: item.video_url,
        images: item.images || [],
        project_url: item.project_url || ''
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating portfolio item:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

export async function deletePortfolioItem(id: string) {
  try {
    const { error } = await supabase
      .from('portfolio_items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting portfolio item:', err);
    return { success: false, message: err.message || 'Server error occurred.' };
  }
}

// 6. Instagram Reels Actions
import { REELS_DATA, ReelItem } from '@/data/reels';

export async function getReels(): Promise<ReelItem[]> {
  try {
    const { data, error } = await supabase
      .from('instagram_reels')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data || data.length === 0) {
      return REELS_DATA;
    }

    return data.map((item: any) => ({
      id: item.id,
      title: item.title,
      category: item.category || 'Web Design',
      description: item.description || '',
      instagramUrl: item.instagram_url || 'https://www.instagram.com/dnbdigitals/',
      viewsBadge: item.views_badge || '',
      duration: item.duration || '0:45',
      gradient: item.gradient || 'from-emerald-500/20 via-zinc-950 to-black',
      thumbnailUrl: item.thumbnail_url || item.preview_url || '',
      previewUrl: item.preview_url || item.thumbnail_url || '',
      topics: item.topics || ['Next.js', 'SEO', 'WebDesign']
    }));
  } catch (err) {
    console.warn('Supabase reels fetch failed, using default reels:', err);
    return REELS_DATA;
  }
}

export async function addReel(reel: Partial<ReelItem>) {
  try {
    const { data, error } = await supabase
      .from('instagram_reels')
      .insert({
        title: reel.title,
        category: reel.category || 'Web Design',
        description: reel.description || '',
        instagram_url: reel.instagramUrl || 'https://www.instagram.com/dnbdigitals/',
        views_badge: reel.viewsBadge || '',
        duration: reel.duration || '0:45',
        gradient: reel.gradient || 'from-emerald-500/20 via-zinc-950 to-black',
        thumbnail_url: reel.thumbnailUrl || reel.previewUrl || '',
        preview_url: reel.previewUrl || reel.thumbnailUrl || '',
        topics: reel.topics || []
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, reel: data };
  } catch (err: any) {
    console.error('Error adding reel to Supabase:', err);
    return { success: false, message: err.message || 'Database error occurred.' };
  }
}

export async function updateReel(id: string, reel: Partial<ReelItem>) {
  try {
    const { error } = await supabase
      .from('instagram_reels')
      .update({
        title: reel.title,
        category: reel.category,
        description: reel.description,
        instagram_url: reel.instagramUrl,
        views_badge: reel.viewsBadge,
        duration: reel.duration,
        gradient: reel.gradient,
        thumbnail_url: reel.thumbnailUrl || reel.previewUrl || '',
        preview_url: reel.previewUrl || reel.thumbnailUrl || '',
        topics: reel.topics
      })
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error updating reel:', err);
    return { success: false, message: err.message || 'Database error occurred.' };
  }
}

export async function deleteReel(id: string) {
  try {
    const { error } = await supabase
      .from('instagram_reels')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting reel:', err);
    return { success: false, message: err.message || 'Database error occurred.' };
  }
}

export async function fetchInstagramReelMetadata(rawUrl: string) {
  try {
    if (!rawUrl || typeof rawUrl !== 'string') {
      return { success: false, message: 'Please provide a valid Instagram URL.' };
    }

    // Extract shortcode
    const match = rawUrl.match(/(?:reel|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (!match || !match[1]) {
      return {
        success: false,
        message: 'Could not detect an Instagram Reel shortcode. Make sure the URL looks like https://www.instagram.com/reel/...'
      };
    }

    const shortcode = match[1];
    const cleanUrl = `https://www.instagram.com/reel/${shortcode}/`;
    const embedUrl = `https://www.instagram.com/reel/${shortcode}/embed`;

    let title = '';
    let description = '';
    let topics: string[] = [];
    let category = 'Web Design';
    let viewsBadge = 'Client Showcase';

    // Attempt 1: Fetch metadata via open scraper with browser user-agent
    try {
      const res = await fetch(cleanUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        },
        next: { revalidate: 3600 }
      });

      if (res.ok) {
        const html = await res.text();
        
        // Extract meta description/caption if present
        const descMatch = html.match(/<meta property="og:description" content="([^"]+)"/i) ||
                          html.match(/<meta name="description" content="([^"]+)"/i);
        
        if (descMatch && descMatch[1]) {
          const rawCaption = descMatch[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
          description = rawCaption;

          // Extract hashtags
          const hashtags = [...rawCaption.matchAll(/#([a-zA-Z0-9_]+)/g)].map(m => m[1]);
          if (hashtags.length > 0) {
            topics = hashtags.slice(0, 4);
          }

          // Use the first line/sentence as title
          const firstLine = rawCaption.split(/[\n.!?]/)[0].trim();
          if (firstLine && firstLine.length > 8) {
            title = firstLine.length > 75 ? firstLine.substring(0, 75) + '...' : firstLine;
          }
        }
      }
    } catch {
      // Fallback silently if Instagram blocks scraper
    }

    // Attempt 2: Smart category & hashtag derivation if caption wasn't fully readable
    const combinedText = (description + ' ' + rawUrl).toLowerCase();

    if (combinedText.includes('speed') || combinedText.includes('performance') || combinedText.includes('500ms')) {
      category = 'Next.js Speed';
      viewsBadge = 'Speed Test';
      if (topics.length === 0) topics = ['Next.js 15', 'SpeedTest', 'CoreWebVitals'];
    } else if (combinedText.includes('redesign') || combinedText.includes('wordpress') || combinedText.includes('revamp')) {
      category = 'Client Redesign';
      viewsBadge = 'Viral Breakdown';
      if (topics.length === 0) topics = ['WebsiteRedesign', 'CaseStudy', 'Conversion'];
    } else if (combinedText.includes('seo') || combinedText.includes('google') || combinedText.includes('rank')) {
      category = 'SEO Strategy';
      viewsBadge = 'SEO Masterclass';
      if (topics.length === 0) topics = ['GoogleSEO', 'Rank1', 'OrganicTraffic'];
    } else if (combinedText.includes('dental') || combinedText.includes('clinic') || combinedText.includes('patient')) {
      category = 'Web Design';
      viewsBadge = 'Healthcare Showcase';
      if (topics.length === 0) topics = ['DentalUI', 'PatientBooking', 'Healthcare'];
    } else if (combinedText.includes('e-commerce') || combinedText.includes('ecommerce') || combinedText.includes('shop')) {
      category = 'E-Commerce';
      viewsBadge = 'CRO Breakdown';
      if (topics.length === 0) topics = ['Shopify', 'NextjsStore', 'Revenue'];
    } else {
      category = 'UI/UX Design';
      viewsBadge = 'Client Showcase';
      if (topics.length === 0) topics = ['Next.js', 'UIUX', 'ModernWeb'];
    }

    // Default title if caption couldn't be scraped due to Instagram login wall
    if (!title) {
      title = `D&B Digitals Reel: ${category} Showcase (${shortcode})`;
    }

    if (!description) {
      description = `Live breakdown and client deliverables for ${category} by D&B Digitals.`;
    }

    return {
      success: true,
      shortcode,
      cleanUrl,
      embedUrl,
      title,
      category,
      description,
      topics,
      viewsBadge,
      duration: '0:45'
    };
  } catch (err: any) {
    console.error('Error fetching reel metadata:', err);
    return { success: false, message: err.message || 'Failed to analyze Instagram Reel.' };
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCharCode(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function extractMetaContent(html: string, keys: string[]): string {
  const metaTags = html.match(/<meta\s+[^>]*>/gi) || [];
  for (const key of keys) {
    const target = key.toLowerCase();
    for (const tag of metaTags) {
      const propMatch = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i);
      if (!propMatch || propMatch[1].toLowerCase() !== target) continue;
      const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
      if (contentMatch && contentMatch[1].trim()) {
        return decodeHtmlEntities(contentMatch[1]);
      }
    }
  }
  return '';
}

function extractLinkHref(html: string, relPattern: RegExp): string {
  const linkTags = html.match(/<link\s+[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const relMatch = tag.match(/\brel\s*=\s*["']([^"']+)["']/i);
    if (!relMatch || !relPattern.test(relMatch[1])) continue;
    const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (hrefMatch && hrefMatch[1].trim()) {
      return decodeHtmlEntities(hrefMatch[1]);
    }
  }
  return '';
}

function cleanProjectTitle(rawTitle: string, siteName: string, hostname: string): string {
  if (siteName && siteName.length >= 2 && siteName.length <= 48) {
    return siteName;
  }
  if (rawTitle) {
    const segments = rawTitle.split(/\s*(?:\||—|–|•|\s-\s)\s*/).map((s) => s.trim()).filter(Boolean);
    const candidate = segments[0] || rawTitle.trim();
    if (candidate.length >= 2 && candidate.length <= 70) {
      return candidate;
    }
    return rawTitle.trim().slice(0, 68);
  }
  const cleanHost = hostname.replace(/^www\./i, '').split('.')[0] || 'Website Project';
  return cleanHost
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function detectCategory(text: string): string {
  const t = text.toLowerCase();
  if (/\b(restaurant|bistro|cafe|dining|menu|reservation|bakery|pizza|food|kitchen|catering|bar)\b/.test(t)) {
    return 'Restaurants';
  }
  if (/\b(dental|dentist|orthodont|clinic|doctor|hospital|healthcare|patient|medical|diagnostic|smile|teeth)\b/.test(t)) {
    return 'Dental Clinics';
  }
  if (/\b(law|legal|attorney|lawyer|advocate|litigation|firm|compliance|notary|court)\b/.test(t)) {
    return 'Law Firms';
  }
  if (/\b(hotel|resort|booking|villa|stay|suites|hospitality|homestay|lodge|tour|travel)\b/.test(t)) {
    return 'Hotels';
  }
  return 'Businesses';
}

function detectTechStack(html: string, headers: Headers): string[] {
  const lower = html.toLowerCase();
  const poweredBy = (headers.get('x-powered-by') || '').toLowerCase();
  const server = (headers.get('server') || '').toLowerCase();
  const detected: string[] = [];

  const add = (name: string) => {
    if (!detected.includes(name)) detected.push(name);
  };

  if (lower.includes('/_next/') || lower.includes('__next_data__') || lower.includes('__next_f') || poweredBy.includes('next.js')) {
    add('Next.js');
    add('React');
  } else if (lower.includes('data-reactroot') || lower.includes('__react_devtools')) {
    add('React');
  }

  if (lower.includes('/_nuxt/') || lower.includes('__nuxt__')) {
    add('Nuxt.js');
    add('Vue.js');
  } else if (lower.includes('data-v-') || lower.includes('vue.min.js')) {
    add('Vue.js');
  }

  if (lower.includes('wp-content/') || lower.includes('wp-includes/') || /name=["']generator["'][^>]*wordpress/i.test(html)) {
    add('WordPress');
  }
  if (lower.includes('cdn.shopify.com') || lower.includes('shopify.theme')) {
    add('Shopify');
  }
  if (lower.includes('website-files.com') || lower.includes('data-wf-page')) {
    add('Webflow');
  }
  if (lower.includes('static.wixstatic.com') || lower.includes('wix-bolt')) {
    add('Wix');
  }
  if (lower.includes('framerusercontent.com') || lower.includes('data-framer-hydrate')) {
    add('Framer');
  }
  if (lower.includes('tailwind') || /class=["'][^"']*(?:flex|grid|rounded-|px-\d|py-\d|bg-zinc|bg-slate|text-emerald)/.test(html)) {
    add('Tailwind CSS');
  }
  if (lower.includes('bootstrap.min.css') || lower.includes('bootstrap.bundle')) {
    add('Bootstrap');
  }
  if (lower.includes('supabase.co')) {
    add('Supabase');
  }
  if (lower.includes('gsap')) {
    add('GSAP');
  }
  if (server.includes('vercel') && !detected.includes('Next.js')) {
    add('Vercel');
  }

  return detected.slice(0, 6);
}

export interface WebsiteMetadataResult {
  success: boolean;
  message: string;
  fieldsFilled?: string[];
  imageSavedLocally?: boolean;
  data?: {
    title: string;
    category: string;
    overview: string;
    description: string;
    projectUrl: string;
    imageUrl: string;
    tech: string[];
  };
}

export async function fetchWebsiteMetadata(rawUrl: string): Promise<WebsiteMetadataResult> {
  const normalized = normalizeUrlInput(rawUrl || '');
  if (!normalized) {
    return { success: false, message: 'Please enter a website URL.' };
  }

  const safety = await isSafePublicUrl(normalized);
  if (!safety.ok) {
    return { success: false, message: safety.reason };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(safety.url.toString(), {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DNBPortfolioBot/1.0; +https://dnbdigitals.in)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      return {
        success: false,
        message: `Website returned HTTP ${res.status}. URL saved — you can fill the details manually.`,
        data: {
          title: cleanProjectTitle('', '', safety.url.hostname),
          category: 'Businesses',
          overview: '',
          description: '',
          projectUrl: safety.url.toString(),
          imageUrl: '',
          tech: [],
        },
      };
    }

    // Re-check final URL after redirects
    const finalUrl = res.url || safety.url.toString();
    const finalCheck = await isSafePublicUrl(finalUrl);
    if (!finalCheck.ok) {
      return { success: false, message: finalCheck.reason };
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return {
        success: false,
        message: 'That URL did not return a standard webpage. Please enter the project details manually.',
      };
    }

    const buffer = await readResponseWithLimit(res, MAX_HTML_BYTES);
    const html = buffer.toString('utf8');

    const titleTagMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const rawTitleTag = titleTagMatch ? decodeHtmlEntities(titleTagMatch[1]) : '';
    const ogTitle = extractMetaContent(html, ['og:title', 'twitter:title']);
    const siteName = extractMetaContent(html, ['og:site_name', 'application-name']);
    const title = cleanProjectTitle(ogTitle || rawTitleTag, siteName, finalCheck.url.hostname);

    let fullDesc = extractMetaContent(html, ['og:description', 'description', 'twitter:description']);
    if (!fullDesc) {
      // Fallback: grab first substantial paragraph inside body
      const paragraphs = html.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) || [];
      for (const p of paragraphs) {
        const clean = decodeHtmlEntities(p.replace(/<[^>]+>/g, ' '));
        if (clean.length >= 45 && clean.length <= 420) {
          fullDesc = clean;
          break;
        }
      }
    }

    let overview = '';
    if (fullDesc) {
      const firstSentence = fullDesc.split(/(?<=[.!?])\s+/)[0]?.trim() || fullDesc;
      overview = firstSentence.length > 130 ? `${firstSentence.slice(0, 127).trim()}...` : firstSentence;
    }

    const canonicalRaw = extractLinkHref(html, /^canonical$/i);
    let projectUrl = finalCheck.url.toString();
    if (canonicalRaw) {
      try {
        projectUrl = new URL(canonicalRaw, finalCheck.url).toString();
      } catch {
        // Keep finalCheck.url
      }
    }

    // Attempt to fetch & save og:image / twitter:image directly to Hostinger local storage
    const rawImage = extractMetaContent(html, ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']);
    let imageUrl = '';
    let imageSavedLocally = false;

    if (rawImage) {
      try {
        const resolvedImgUrl = new URL(rawImage, finalCheck.url).toString();
        const savedLocal = await downloadAndSaveRemoteImage(resolvedImgUrl);
        if (savedLocal) {
          imageUrl = savedLocal;
          imageSavedLocally = true;
        }
      } catch {
        // Ignore bad image URL
      }
    }

    const tech = detectTechStack(html, res.headers);
    const category = detectCategory(`${title} ${projectUrl} ${fullDesc} ${rawTitleTag}`);

    const fieldsFilled: string[] = [];
    if (title) fieldsFilled.push('title');
    if (category) fieldsFilled.push('category');
    if (overview) fieldsFilled.push('overview');
    if (fullDesc) fieldsFilled.push('description');
    if (imageUrl) fieldsFilled.push('preview image');
    if (tech.length > 0) fieldsFilled.push(`${tech.length} tech ${tech.length === 1 ? 'tag' : 'tags'}`);

    return {
      success: true,
      message: `Auto-filled ${fieldsFilled.join(', ')}${imageSavedLocally ? ' (image saved locally)' : ''}.`,
      fieldsFilled,
      imageSavedLocally,
      data: {
        title,
        category,
        overview,
        description: fullDesc,
        projectUrl,
        imageUrl,
        tech,
      },
    };
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      success: false,
      message: isAbort
        ? 'That website took too long to respond. URL saved — please fill the remaining details manually.'
        : 'Could not read that website automatically. URL saved — please fill the details manually.',
      data: {
        title: cleanProjectTitle('', '', safety.url.hostname),
        category: 'Businesses',
        overview: '',
        description: '',
        projectUrl: safety.url.toString(),
        imageUrl: '',
        tech: [],
      },
    };
  } finally {
    clearTimeout(timeout);
  }
}
