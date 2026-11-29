/**
 * Declarative description of the five editable profile sections.
 *
 * The edit screen renders from this rather than hand-writing five near-identical
 * forms. Adding a field is one entry here; nothing else changes.
 *
 * `key` matches the DTO property the backend expects, so the payload is built by
 * picking these keys straight off the form state.
 * `lookup` names a category in the lookup_option table - the picker is fed from
 * /reference/options, never a hardcoded array.
 */

export type FieldKind =
  | "select"
  | "multiselect"
  | "text"
  | "textarea"
  | "number"
  | "date"
  /** Clock wheel. Stored as "HH:mm:ss" to match the MySQL TIME column. */
  | "time"
  | "chips";

export type FieldSpec = {
  key: string;
  label: string;
  /** Blocks Save until it has a value, and is shown with a red asterisk. */
  required?: boolean;
  kind: FieldKind;
  /** lookup_option category, for select/multiselect/chips. */
  lookup?: string;
  placeholder?: string;
  /** Show the first N options as tappable chips under the field. */
  suggest?: number;
  /** Options come from the server as the user types. See OptionSheet.onSearch. */
  remote?: "city";
  keyboard?: "default" | "numeric" | "phone-pad";
};

export type SectionSpec = {
  key: string;
  title: string;
  subtitle: string;
  /** profileAPI method names for load and save. */
  get:
    | "getBasicInfo"
    | "getContactInfo"
    | "getEducationInfo"
    | "getReligionInfo"
    | "getFamilyInfo";
  patch:
    | "updateBasicInfo"
    | "updateContactInfo"
    | "updateEducationInfo"
    | "updateReligionInfo"
    | "updateFamilyInfo";
  fields: FieldSpec[];
};

export const SECTIONS: Record<string, SectionSpec> = {
  basic: {
    key: "basic",
    title: "Basic details / सामान्य जानकारी",
    subtitle: "Update these details to get suitable matches / बुनियादी व्यक्तिगत जानकारी",
    get: "getBasicInfo",
    patch: "updateBasicInfo",
    fields: [
      {
        key: "name",
        label: "Full name / नाम",
        kind: "text",
        placeholder: "Your name",
        required: true,
      },
      {
        key: "gender",
        label: "Gender / लिंग",
        kind: "chips",
        lookup: "gender",
        required: true,
      },
      {
        key: "dateOfBirth",
        label: "Date of birth / जन्म तिथि",
        kind: "date",
        required: true,
      },
      // The one field in this section that stays optional - a profile is
      // discoverable without it, unlike the five fields above.
      {
        key: "height",
        label: "Height / ऊंचाई",
        kind: "select",
        lookup: "height",
      },
      {
        key: "maritalStatus",
        label: "Marital status / वैवाहिक स्थिति",
        kind: "chips",
        lookup: "marital_status",
        required: true,
      },
      // Asked for here rather than at sign-up. Sign-up is the worst place for
      // anything that is not strictly needed to create the account - every
      // extra field is a chance to stop before there is one - but a profile
      // still needs it to be reachable, so it is required here.
      {
        key: "mobileNo",
        label: "Mobile number / मोबाइल नंबर",
        kind: "text",
        keyboard: "phone-pad",
        placeholder: "10-digit number",
        required: true,
      },
    ],
  },

  contact: {
    key: "contact",
    title: "Contact details / संपर्क जानकारी",
    subtitle: "Only shared with profiles you connect with / केवल जुड़े हुए सदस्यों के साथ साझा की जाती है",
    get: "getContactInfo",
    patch: "updateContactInfo",
    // Mobile number lives on Basic details only, not here too - it is
    // required there now, and the wizard keeps each section's fetched values
    // in its own independent copy for the length of the session. A second
    // "Mobile number" field here would show blank right after being filled
    // in on Basic details, since this section's copy was fetched before that
    // save happened and nothing re-syncs it mid-session.
    fields: [
      {
        key: "whatsappNo",
        label: "WhatsApp number / व्हाट्सएप नंबर",
        kind: "text",
        keyboard: "phone-pad",
      },
      // State remains a normal picker. City uses the same searchable city
      // picker as birth place, so a member is not restricted to the small
      // dropdown for the selected state and can add a missing city themselves.
      { key: "state", label: "State / राज्य", kind: "select" },
      { key: "city", label: "City / शहर", kind: "select", remote: "city", suggest: 5 },
      { key: "country", label: "Country / देश", kind: "text", placeholder: "India" },
      { key: "presentAddress", label: "Present address / वर्तमान पता", kind: "textarea" },
      { key: "permanentAddress", label: "Permanent address / स्थायी पता", kind: "textarea" },
    ],
  },

  education: {
    key: "education",
    title: "Education & occupation / शिक्षा और व्यवसाय",
    subtitle: "Update these details to get suitable matches / पढ़ाई और काम की जानकारी",
    get: "getEducationInfo",
    patch: "updateEducationInfo",
    fields: [
      {
        key: "employedIn",
        label: "Employed in / किस सेक्टर में कार्यरत हैं",
        kind: "chips",
        lookup: "employed_in",
      },
      { key: "organization", label: "Organisation / कंपनी या विभाग का नाम", kind: "text" },
      { key: "workCity", label: "Work city / नौकरी/काम का शहर", kind: "text" },
      {
        key: "annualIncome",
        label: "Annual income / सालाना आय",
        kind: "select",
        lookup: "annual_income",
      },
      { key: "occupationDetails", label: "Role details / पद (Designation)", kind: "text" },
      {
        key: "profession",
        label: "Profession / पेशा",
        kind: "select",
        lookup: "profession",
        suggest: 5,
      },
      {
        key: "education",
        label: "Highest degree / उच्चतम डिग्री/शिक्षा",
        kind: "select",
        lookup: "education",
        suggest: 5,
      },
      { key: "educationDetails", label: "College / university / कॉलेज या यूनिवर्सिटी", kind: "text" },
    ],
  },

  religion: {
    key: "religion",
    title: "Religion & astro / धर्म और कुंडली",
    subtitle: "Helps families match horoscopes / कुंडली और गोत्र मिलान",
    get: "getReligionInfo",
    patch: "updateReligionInfo",
    fields: [
      {
        key: "placeOfBirth",
        label: "Place of birth (city) / जन्म स्थान (शहर)",
        kind: "select",
        remote: "city",
      },
      {
        key: "timeOfBirth",
        label: "Time of birth / जन्म समय",
        kind: "time",
        placeholder: "Select time",
      },
      { key: "manglik", label: "Manglik / मांगलिक", kind: "chips", lookup: "manglik" },
      { key: "gotra", label: "Gotra / गोत्र", kind: "text" },
      {
        key: "motherTongue",
        label: "Mother tongue / मातृभाषा",
        kind: "select",
        lookup: "mother_tongue",
      },
      { key: "zodiac", label: "Rashi / राशि", kind: "select", lookup: "rashi" },
      {
        key: "nakshatra",
        label: "Nakshatra / नक्षत्र",
        kind: "select",
        lookup: "nakshatra",
      },
    ],
  },

  other: {
    key: "other",
    title: "Lifestyle & habits / लाइफस्टाइल और आदतें",
    subtitle: "Helps families shortlist you / जीवनशैली और शारीरिक विवरण",
    get: "getBasicInfo",
    patch: "updateBasicInfo",
    fields: [
      {
        key: "weight",
        label: "Weight (kg) / वजन (किलो)",
        kind: "number",
        keyboard: "numeric",
      },
      {
        key: "profileCreatedBy",
        label: "Profile created by / प्रोफाइल किसने बनाया",
        kind: "chips",
        lookup: "profile_created_by",
      },
      {
        key: "complexion",
        label: "Complexion / रंग-रूप",
        kind: "select",
        lookup: "complexion",
      },
      { key: "diet", label: "Diet / खान-पान (शाकाहारी/मांसाहारी)", kind: "chips", lookup: "diet" },
      {
        key: "bloodGroup",
        label: "Blood group / ब्लड ग्रुप",
        kind: "select",
        lookup: "blood_group",
      },
      {
        key: "disability",
        label: "Disability / कोई दिव्यांगता",
        kind: "chips",
        lookup: "disability",
      },
    ],
  },

  about: {
    key: "about",
    title: "About me / अपने बारे में",
    subtitle: "The part people actually read / अपने और पसंद के बारे में लिखें",
    get: "getFamilyInfo",
    patch: "updateFamilyInfo",
    fields: [
      {
        key: "aboutMyself",
        label: "About me / अपने बारे में",
        kind: "textarea",
        placeholder: "A few lines about yourself / अपने बारे में कुछ शब्द लिखें",
      },
      {
        key: "partnerPreferences",
        label: "Partner preferences / जीवनसाथी से अपेक्षाएं",
        kind: "textarea",
        placeholder: "Partner expectations / कैसा जीवनसाथी चाहते हैं",
      },
    ],
  },

  family: {
    key: "family",
    title: "Family details / परिवार की जानकारी",
    subtitle: "Update these details to get suitable matches / परिवार और रिश्तेदारों का विवरण",
    get: "getFamilyInfo",
    patch: "updateFamilyInfo",
    fields: [
      { key: "fathersName", label: "Father's name / पिता का नाम", kind: "text" },
      {
        key: "fathersOccupation",
        label: "Father's occupation / पिता का काम/व्यवसाय",
        kind: "select",
        lookup: "profession",
        suggest: 5,
      },
      {
        key: "fathersContactNo",
        label: "Father's contact / पिता का मोबाइल नंबर",
        kind: "text",
        keyboard: "phone-pad",
      },
      { key: "mothersName", label: "Mother's name / माता का नाम", kind: "text" },
      {
        key: "mothersOccupation",
        label: "Mother's occupation / माता का काम/गृहणी",
        kind: "select",
        lookup: "profession",
        suggest: 5,
      },
      {
        key: "marriedBrothers",
        label: "Married brothers / शादीशुदा भाई",
        kind: "number",
        keyboard: "numeric",
      },
      {
        key: "unmarriedBrothers",
        label: "Unmarried brothers / अविवाहित भाई",
        kind: "number",
        keyboard: "numeric",
      },
      {
        key: "marriedSisters",
        label: "Married sisters / शादीशुदा बहनें",
        kind: "number",
        keyboard: "numeric",
      },
      {
        key: "unmarriedSisters",
        label: "Unmarried sisters / अविवाहित बहनें",
        kind: "number",
        keyboard: "numeric",
      },
      {
        key: "maternalUnclesName",
        label: "Maternal uncle's name (Mama) / मामा का नाम",
        kind: "text",
      },
      {
        key: "maternalUnclesGotra",
        label: "Maternal uncle's gotra / ननिहाल का गोत्र (मामा का गोत्र)",
        kind: "text",
      },
      {
        key: "houseStatus",
        label: "House status / मकान का प्रकार",
        kind: "chips",
        lookup: "house_status",
      },
      { key: "carStatus", label: "Car status / कार/वाहन", kind: "chips", lookup: "car_status" },
    ],
  },
};

/**
 * Section order for the profile screen's cards.
 *
 * The setup wizard uses its own order - see STEPS in profile-setup.tsx - since
 * it has an extra photos step and deliberately ends on About me.
 */
export const SECTION_ORDER = [
  "basic",
  "other",
  "education",
  "religion",
  "family",
  "contact",
  "about",
] as const;

/**
 * Builds the PATCH body for a section.
 *
 * Only that section's keys are sent. Posting the whole form state would either
 * be rejected or, worse, silently overwrite fields the user never opened -
 * the split endpoints exist precisely so each save is narrow.
 *
 * Numbers are coerced because TextInput always hands back a string, and an
 * empty one has to become null rather than 0.
 */
export function buildPayload(spec: SectionSpec, values: Record<string, any>) {
  const payload: Record<string, any> = {};

  for (const field of spec.fields) {
    const value = values[field.key];
    if (value === undefined) continue;

    if (field.kind === "number") {
      payload[field.key] =
        value === "" || value === null ? null : Number(value);
    } else if (field.kind === "date") {
      if (value === "" || value === null) {
        payload[field.key] = null;
      } else {
        const s = String(value).trim();
        payload[field.key] = s.includes("T") ? s : `${s}T00:00:00`;
      }
    } else {
      payload[field.key] = value;
    }
  }

  return payload;
}

/**
 * The first required field this section is missing, or null when it is complete.
 *
 * Enforced in the app rather than by the server, deliberately: the endpoints
 * PATCH one field at a time and treat null as "leave alone", which is what lets
 * every other screen save a partial section. Making the name non-null at that
 * layer would break those. This is a rule about one form, so it lives with the
 * form.
 */
export function firstMissingRequired(
  spec: SectionSpec,
  values: Record<string, any>,
): FieldSpec | null {
  for (const field of spec.fields) {
    if (!field.required) continue;
    const v = values[field.key];
    if (v === null || v === undefined || String(v).trim() === "") return field;
  }
  return null;
}

/**
 * Every required field this section is missing, keyed by field.key.
 *
 * Used to mark every empty required field red at once instead of blocking Save
 * on an alert about only the first one - so filling one and pressing Save does
 * not just surface the next one in a loop.
 */
export function missingRequiredKeys(
  spec: SectionSpec,
  values: Record<string, any>,
): string[] {
  return spec.fields
    .filter((field) => field.required)
    .filter((field) => {
      const v = values[field.key];
      return v === null || v === undefined || String(v).trim() === "";
    })
    .map((field) => field.key);
}
