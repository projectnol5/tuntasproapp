import type { PhotoData, ReportData } from './types';

function addPhotos(target: PhotoData[], photos: PhotoData[] | undefined, label?: string): void {
  for (const photo of photos ?? []) {
    if (photo.dataUrl) target.push({ ...photo, label: label ?? photo.label });
  }
}

export function collectReportPhotos(report: ReportData): PhotoData[] {
  const photos: PhotoData[] = [];

  if (report.activityType === 'meeting') {
    addPhotos(photos, report.meetingPhotos, 'Saat Meeting');
    addPhotos(photos, report.attendancePhotos, 'Absensi');
  }

  if (report.activityType === 'repair') {
    addPhotos(photos, report.repairPhotos?.before, 'Sebelum Dikerjakan');
    addPhotos(photos, report.repairPhotos?.during, 'Sedang Dikerjakan');
    addPhotos(photos, report.repairPhotos?.after, 'Setelah Selesai Dikerjakan');
  }

  if (report.activityType !== 'iuran') {
    for (const store of report.stores) {
      addPhotos(photos, store.picPhoto ? [store.picPhoto] : [], 'PIC');
      addPhotos(photos, store.storefrontPhoto ? [store.storefrontPhoto] : [], 'Toko');
    }
    if (report.handover.picPhoto) {
      addPhotos(photos, [report.handover.picPhoto], 'PIC Penyerah');
    }
  }

  addPhotos(photos, report.goodsPhotos);
  addPhotos(photos, report.receipt.photos, 'Struk');
  if (report.handover.moneyPhoto) {
    addPhotos(photos, [report.handover.moneyPhoto], 'Serah Terima Uang');
  }

  return photos;
}
