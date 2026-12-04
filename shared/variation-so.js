// Only explicitly selected SO rows become a variation. PDF output is untrusted.
export function selectVariationRows(rows, selected) {
  if (!Array.isArray(rows) || !Array.isArray(selected)) throw new Error('รายการ SO ไม่ถูกต้อง');
  const indices = [...new Set(selected)];
  if (!indices.length) throw new Error('เลือกรายการที่เพิ่มอย่างน้อย 1 รายการ');
  return indices.map(index => {
    if (!Number.isInteger(index) || index < 0 || index >= rows.length) throw new Error('รายการที่เลือกไม่ถูกต้อง');
    const row = rows[index];
    const desc = String(row?.desc || '').trim();
    if (!desc) throw new Error('รายการที่เลือกไม่มีชื่อสินค้า');
    return { sourceRow: index + 1, desc, size: String(row.size || '').trim(),
      qty: String(row.qty ?? '').trim(), unit: String(row.unit || '').trim() };
  });
}

// Called within the same transaction that approves the variation and its value.
export function variationProductionPatch(project, variation, by, at) {
  const selected = variation.addedItems;
  if (variation.sign < 0 || !Array.isArray(selected) || !selected.length || variation.productionReleasedAt) return {};
  if (project.status === 'cancelled' || project.cancelPending || project.cancelCollect) throw new Error('งานยกเลิก/รอยกเลิก ไม่สามารถส่งผลิต');
  if (['Stock', 'SS'].includes(project.orderType)) throw new Error('ประเภทงานนี้ไม่รองรับรายการเพิ่มจาก SO');
  const items = Array.isArray(project.qtItems) ? project.qtItems : [];
  // A prior append without its release marker is ambiguous; never guess and duplicate.
  if (items.some(item => item.variationId === variation.id)) throw new Error('รายการนี้เคยส่งผลิตแล้ว โปรดตรวจข้อมูลก่อนส่งซ้ำ');
  const additions = selected.map(row => {
    if (!String(row.desc || '').trim()) throw new Error('รายการเพิ่มไม่มีชื่อสินค้า');
    return { desc: row.desc, size: row.size || '', qty: row.qty || '', unit: row.unit || '',
      price: 0, amount: 0, prodSteps: {}, extraSteps: [], variationId: variation.id,
      variationSourceRow: row.sourceRow, variationSourceUrl: variation.soSource?.url || '' };
  });
  variation.productionBefore = {
    received: !!project.productionReceived, receivedAt: project.productionReceivedAt || '', receivedBy: project.productionReceivedBy || '',
    arranged: !!project.productionArranged, arrangedAt: project.productionArrangedAt || '', arrangedBy: project.productionArrangedBy || '',
    done: !!project.productionDone, manualDone: !!project.prodManualDone,
    doneAt: project.productionDoneAt || '', doneBy: project.productionDoneBy || '',
    handoffReceived: !!project.prodHandoffReceived,
    qcPassed: !!project.qcPassed, qcPassedBy: project.qcPassedBy || '', qcPassedAt: project.qcPassedAt || '',
    closeStatus: project.closeStatus || '', closedDate: project.closedDate || '', status: project.status || '',
  };
  variation.productionReleasedAt = at;
  variation.productionReleasedBy = by;
  return { qtItems: [...items, ...additions], soReleased: true,
    productionReceived: false, productionArranged: false, productionDone: false, prodManualDone: false,
    productionReceivedAt: '', productionReceivedBy: '', productionArrangedAt: '', productionArrangedBy: '',
    productionDoneAt: '', productionDoneBy: '',
    prodHandoffReceived: false, productionSkipped: false, noProduction: false, billOnly: false,
    qcPassed: false, qcPassedBy: '', qcPassedAt: '',
    variationProductionActive: true, reopenForWork: true,
    closeStatus: '', closedDate: '', status: 'active',
    returnedTo: '', condReturnActive: false };
}
