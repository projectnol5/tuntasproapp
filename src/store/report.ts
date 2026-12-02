import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { supabase } from '../lib/supabase';
import type {
  ActivityType,
  MeetingSubType,
  StoreEntry,
  ItemRow,
  PhotoData,
  ReportData,
  HandoverData,
  ApproverData,
  RepairPhotoStage,
} from '../lib/types';
import { todayISO, generateReportCode } from '../lib/format';

const STORAGE_KEY = 'tuntas-pro-report';

function createEmptyStore(): StoreEntry {
  return {
    id: `store-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    picName: '',
    storeName: '',
    address: '',
  };
}

function createEmptyItem(): ItemRow {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: '',
    qty: 1,
    price: 0,
  };
}

function createEmptyReport(): ReportData {
  return {
    activityType: null,
    meetingSubType: undefined,
    meetingSubTypeOther: '',
    reportDate: todayISO(),
    stores: [createEmptyStore()],
    items: [createEmptyItem()],
    goodsPhotos: [],
    meetingPhotos: [],
    attendancePhotos: [],
    repairPhotos: { before: [], during: [], after: [] },
    receipt: {
      photos: [],
      receiptNumber: '',
      receiptTotal: 0,
      branchCode: '',
      branchName: '',
    },
    handover: {
      amount: 0,
      picName: '',
      recipient: '',
      title: '',
    },
    createdBy: { name: '', position: '' },
    approvedBy: { name: '', position: '' },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

interface ReportStore {
  report: ReportData;
  currentStep: number;
  hasDraft: boolean;
  startedFromDraft: boolean;

  setActivityType: (type: ActivityType) => void;
  setMeetingSubType: (sub: MeetingSubType) => void;
  setMeetingSubTypeOther: (text: string) => void;
  setReportDate: (date: string) => void;

  addStore: () => void;
  removeStore: (id: string) => void;
  updateStore: (id: string, partial: Partial<StoreEntry>) => void;
  setStorePhoto: (storeId: string, field: 'picPhoto' | 'storefrontPhoto', photo: PhotoData) => void;
  removeStorePhoto: (storeId: string, field: 'picPhoto' | 'storefrontPhoto') => void;

  addItem: () => void;
  removeItem: (id: string) => void;
  updateItem: (id: string, partial: Partial<ItemRow>) => void;

  addGoodsPhotos: (photos: PhotoData[]) => void;
  removeGoodsPhoto: (id: string) => void;
  addMeetingPhotos: (photos: PhotoData[]) => void;
  removeMeetingPhoto: (id: string) => void;
  addAttendancePhotos: (photos: PhotoData[]) => void;
  removeAttendancePhoto: (id: string) => void;
  addRepairPhotos: (stage: RepairPhotoStage, photos: PhotoData[]) => void;
  removeRepairPhoto: (stage: RepairPhotoStage, id: string) => void;

  addReceiptPhotos: (photos: PhotoData[]) => void;
  removeReceiptPhoto: (id: string) => void;
  setReceiptNumber: (num: string) => void;
  setReceiptTotal: (total: number) => void;
  setBranchCode: (code: string) => void;
  setBranchName: (name: string) => void;

  setHandover: (partial: Partial<HandoverData>) => void;
  setHandoverPhoto: (photo: PhotoData) => void;
  removeHandoverPhoto: () => void;
  setHandoverPicPhoto: (photo: PhotoData) => void;
  removeHandoverPicPhoto: () => void;

  setCreatedBy: (partial: Partial<ApproverData>) => void;
  setApprovedBy: (partial: Partial<ApproverData>) => void;

  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;

  loadDraft: () => void;
  startFresh: () => void;
  submitReport: () => Promise<void>;
  resetReport: () => void;
  loadSubmittedReports: () => Promise<void>;

  submittedReports: ReportData[];
  deleteSubmittedReport: (code: string) => Promise<void>;
}

function updateTimestamp(report: ReportData): ReportData {
  return { ...report, updatedAt: new Date().toISOString() };
}

function normalizeReport(report: Partial<ReportData>): ReportData {
  const defaults = createEmptyReport();
  return {
    ...defaults,
    ...report,
    stores: report.stores ?? defaults.stores,
    items: report.items ?? defaults.items,
    goodsPhotos: report.goodsPhotos ?? [],
    meetingPhotos: report.meetingPhotos ?? [],
    attendancePhotos: report.attendancePhotos ?? [],
    repairPhotos: { ...defaults.repairPhotos, ...(report.repairPhotos ?? {}) },
    receipt: { ...defaults.receipt, ...(report.receipt ?? {}) },
    handover: { ...defaults.handover, ...(report.handover ?? {}) },
    createdBy: { ...defaults.createdBy, ...(report.createdBy ?? {}) },
    approvedBy: { ...defaults.approvedBy, ...(report.approvedBy ?? {}) },
  };
}

function generateReceiptNumber(receipt: ReportData['receipt']): string {
  if (!receipt.branchCode || !receipt.branchName) return '';
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const seq = String(Math.floor(Math.random() * 9000) + 1000);
  return `${receipt.branchCode}-${ymd}-${seq}`;
}

export const useReportStore = create<ReportStore>()(
  persist(
    (set, get) => ({
      report: createEmptyReport(),
      currentStep: 0,
      hasDraft: false,
      startedFromDraft: false,

      setActivityType: (type) =>
        set((s) => ({
          report: updateTimestamp({ ...s.report, activityType: type }),
        })),

      setMeetingSubType: (sub) =>
        set((s) => ({
          report: updateTimestamp({ ...s.report, meetingSubType: sub }),
        })),

      setMeetingSubTypeOther: (text) =>
        set((s) => ({
          report: updateTimestamp({ ...s.report, meetingSubTypeOther: text }),
        })),

      setReportDate: (date) =>
        set((s) => ({
          report: updateTimestamp({ ...s.report, reportDate: date }),
        })),

      addStore: () =>
        set((s) => ({
          report: updateTimestamp({ ...s.report, stores: [...s.report.stores, createEmptyStore()] }),
        })),

      removeStore: (id) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            stores: s.report.stores.filter((st) => st.id !== id),
          }),
        })),

      updateStore: (id, partial) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            stores: s.report.stores.map((st) => (st.id === id ? { ...st, ...partial } : st)),
          }),
        })),

      setStorePhoto: (storeId, field, photo) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            stores: s.report.stores.map((st) =>
              st.id === storeId ? { ...st, [field]: photo } : st,
            ),
          }),
        })),

      removeStorePhoto: (storeId, field) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            stores: s.report.stores.map((st) =>
              st.id === storeId ? { ...st, [field]: undefined } : st,
            ),
          }),
        })),

      addItem: () =>
        set((s) => ({
          report: updateTimestamp({ ...s.report, items: [...s.report.items, createEmptyItem()] }),
        })),

      removeItem: (id) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            items: s.report.items.filter((it) => it.id !== id),
          }),
        })),

      updateItem: (id, partial) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            items: s.report.items.map((it) => (it.id === id ? { ...it, ...partial } : it)),
          }),
        })),

      addGoodsPhotos: (photos) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            goodsPhotos: [...s.report.goodsPhotos, ...photos].slice(0, 4),
          }),
        })),

      removeGoodsPhoto: (id) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            goodsPhotos: s.report.goodsPhotos.filter((p) => p.id !== id),
          }),
        })),

      addMeetingPhotos: (photos) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            meetingPhotos: [...(s.report.meetingPhotos ?? []), ...photos].slice(0, 4),
          }),
        })),

      removeMeetingPhoto: (id) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            meetingPhotos: (s.report.meetingPhotos ?? []).filter((p) => p.id !== id),
          }),
        })),

      addAttendancePhotos: (photos) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            attendancePhotos: [...(s.report.attendancePhotos ?? []), ...photos].slice(0, 4),
          }),
        })),

      removeAttendancePhoto: (id) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            attendancePhotos: (s.report.attendancePhotos ?? []).filter((p) => p.id !== id),
          }),
        })),

      addRepairPhotos: (stage, photos) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            repairPhotos: {
              ...(s.report.repairPhotos ?? { before: [], during: [], after: [] }),
              [stage]: [...(s.report.repairPhotos?.[stage] ?? []), ...photos].slice(0, 4),
            },
          }),
        })),

      removeRepairPhoto: (stage, id) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            repairPhotos: {
              ...(s.report.repairPhotos ?? { before: [], during: [], after: [] }),
              [stage]: (s.report.repairPhotos?.[stage] ?? []).filter((p) => p.id !== id),
            },
          }),
        })),

      addReceiptPhotos: (photos) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            receipt: { ...s.report.receipt, photos: [...s.report.receipt.photos, ...photos] },
          }),
        })),

      removeReceiptPhoto: (id) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            receipt: {
              ...s.report.receipt,
              photos: s.report.receipt.photos.filter((p) => p.id !== id),
            },
          }),
        })),

      setReceiptNumber: (num) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            receipt: { ...s.report.receipt, receiptNumber: num },
          }),
        })),

      setReceiptTotal: (total) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            receipt: { ...s.report.receipt, receiptTotal: total },
          }),
        })),

      setBranchCode: (code) =>
        set((s) => {
          const receipt = { ...s.report.receipt, branchCode: code };
          receipt.receiptNumber = generateReceiptNumber(receipt);
          return { report: updateTimestamp({ ...s.report, receipt }) };
        }),

      setBranchName: (name) =>
        set((s) => {
          const receipt = { ...s.report.receipt, branchName: name };
          receipt.receiptNumber = generateReceiptNumber(receipt);
          return { report: updateTimestamp({ ...s.report, receipt }) };
        }),

      setHandover: (partial) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            handover: { ...s.report.handover, ...partial },
          }),
        })),

      setHandoverPhoto: (photo) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            handover: { ...s.report.handover, moneyPhoto: photo },
          }),
        })),

      removeHandoverPhoto: () =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            handover: { ...s.report.handover, moneyPhoto: undefined },
          }),
        })),

      setHandoverPicPhoto: (photo) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            handover: { ...s.report.handover, picPhoto: photo },
          }),
        })),

      removeHandoverPicPhoto: () =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            handover: { ...s.report.handover, picPhoto: undefined },
          }),
        })),

      setCreatedBy: (partial) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            createdBy: { ...s.report.createdBy, ...partial },
          }),
        })),

      setApprovedBy: (partial) =>
        set((s) => ({
          report: updateTimestamp({
            ...s.report,
            approvedBy: { ...s.report.approvedBy, ...partial },
          }),
        })),

      setStep: (step) => set({ currentStep: step }),

      nextStep: () => set((s) => ({ currentStep: s.currentStep + 1 })),
      prevStep: () => set((s) => ({ currentStep: Math.max(0, s.currentStep - 1) })),

      loadDraft: () => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (parsed.state?.report) {
              set({
                report: normalizeReport(parsed.state.report),
                hasDraft: false,
                startedFromDraft: true,
              });
            }
          } catch {
            // ignore
          }
        }
      },

      startFresh: () => {
        set({ report: createEmptyReport(), currentStep: 0, hasDraft: false, startedFromDraft: false });
      },

      submittedReports: [],

      submitReport: async () => {
        const { data, error } = await supabase.rpc('submit_report', {
          p_data: get().report,
        });
        if (error) throw error;

        const row = Array.isArray(data) ? data[0] : data;
        const reportNumber: number = (row as { report_number: number }).report_number;
        const reportCode: string = (row as { report_code: string }).report_code;

        const submitted = updateTimestamp({
          ...get().report,
          reportNumber,
          reportCode,
          submittedAt: new Date().toISOString(),
        });
        set((s) => ({
          report: submitted,
          submittedReports: [submitted, ...s.submittedReports],
        }));
      },

      loadSubmittedReports: async () => {
        const { data, error } = await supabase
          .from('reports')
          .select('data, report_code, report_number, submitted_at')
          .order('submitted_at', { ascending: false });
        if (error) throw error;

        const rows = (data || []) as {
          data: ReportData;
          report_code: string;
          report_number: number;
          submitted_at: string;
        }[];
        const reports = rows.map((row) => ({
          ...normalizeReport(row.data),
          reportCode: row.report_code,
          reportNumber: row.report_number,
          submittedAt: row.submitted_at,
        }));
        set({ submittedReports: reports });
      },

      deleteSubmittedReport: async (code: string) => {
        const { error } = await supabase.from('reports').delete().eq('report_code', code);
        if (error) throw error;
        set((s) => ({
          submittedReports: s.submittedReports.filter((r) => r.reportCode !== code),
        }));
      },

      resetReport: () => {
        set({ report: createEmptyReport(), currentStep: 0, hasDraft: false, startedFromDraft: false });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        report: state.report,
        currentStep: state.currentStep,
        submittedReports: state.submittedReports,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && state.report && state.report.activityType) {
          state.hasDraft = true;
        }
      },
    },
  ),
);
