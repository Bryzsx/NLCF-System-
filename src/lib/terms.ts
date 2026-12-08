// The Terms & Accountability section, transcribed from the original
// NLCF Equipment Borrowing and Accountability Agreement (Form 1).

export const AGREEMENT_INTRO = `This Agreement is made between the Worship Ministry and the requesting individual,
group, or ministry for the temporary use of the equipment listed below for the approved activity or purpose.

By signing this Agreement, the borrower acknowledges and accepts responsibility for the
proper use, handling, safekeeping, and return of all equipment released by the Worship
Ministry, subject to the terms and conditions stated herein.`;

export const TERMS: { title: string; body: string }[] = [
  {
    title: "1. Proper Use and Handling",
    body: `All borrowed equipment shall be used only for the stated activity and shall be handled
responsibly and according to its intended purpose. Equipment shall not be
transferred, lent, or entrusted to another group without prior approval from the
Worship Ministry.`,
  },
  {
    title: "2. Responsibility for Borrowed Equipment",
    body: `The borrower assumes responsibility for all equipment from the time it is released
until it is formally returned and checked by the assigned custodian or Worship
Ministry representative.`,
  },
  {
    title: "3. Damage Due to Mishandling or Negligence",
    body: `The borrower shall be accountable for any damage resulting from improper handling,
misuse, negligence, unauthorized modification, or failure to follow proper operating
procedures while the equipment is under their custody.`,
  },
  {
    title: "4. Repair or Replacement",
    body: `If any borrowed item requires repair because of damage attributable to the
borrower's handling, the borrower shall coordinate with the Worship Ministry
regarding the appropriate repair or replacement. No repair, alteration, or replacement
shall be undertaken without prior coordination and approval.`,
  },
  {
    title: "5. Lost or Missing Items",
    body: `Any equipment, accessory, cable, stand, or other item that is lost or cannot be
accounted for while under the borrower's custody shall be reported immediately. The
borrower shall be responsible for coordinating the replacement of the lost item with
an item of the same or equivalent specification, subject to the approval of the
Worship Ministry.`,
  },
  {
    title: "6. Condition Check and Inventory",
    body: `The borrower and the assigned custodian/Worship Ministry representative shall
conduct an inventory and condition check during both the release and return of the
equipment. Any existing damage or issue should be recorded before release.`,
  },
  {
    title: "7. Return of Equipment",
    body: `All borrowed equipment, including cables, stands, accessories, and other
components, shall be returned immediately after the activity unless otherwise agreed
upon. Items must be returned complete, properly arranged, and in substantially the
same condition in which they were released, allowing for normal use.`,
  },
  {
    title: "8. Reporting of Incidents",
    body: `Any malfunction, accidental damage, loss, or other incident involving the borrowed
equipment shall be reported immediately to the assigned custodian or Worship
Ministry leader. The borrower shall not attempt repairs unless authorized.`,
  },
];

export const ACKNOWLEDGMENT = `I, the undersigned representative of the requesting ministry/group, acknowledge that I have read and
understood the terms stated in this Agreement. I accept responsibility for the equipment
released to our group and agree to ensure its proper use, safekeeping, and return.

I further acknowledge that any loss or damage attributable to misuse, mishandling,
negligence, or failure to exercise reasonable care while the equipment is under our custody
may require appropriate repair or replacement in coordination with and subject to the
approval of the Worship Ministry.`;

export const APPROVAL_TEXT = `By signing below, the Worship Ministry representatives confirm their approval of the
borrowing request, subject to the terms and conditions stated in this Agreement and the
availability and condition of the requested equipment.`;

/** Join the transcription's hard line breaks; keep blank-line paragraph breaks. */
export function reflow(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((para) => para.replace(/\s*\n\s*/g, " "))
    .join("\n\n");
}
