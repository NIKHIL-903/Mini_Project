export const USER_ROLES = {
  RESIDENT: 'resident',
  ADMIN: 'admin',
  SECURITY: 'security',
  ELECTRICIAN: 'electrician',
  PLUMBER: 'plumber',
  STRUCTURAL_TECHNICIAN: 'structural_technician',
};

export const ROLE_OPTIONS = [
  { value: USER_ROLES.RESIDENT, label: 'Resident' },
  { value: USER_ROLES.ADMIN, label: 'Admin' },
  { value: USER_ROLES.SECURITY, label: 'Security' },
  { value: USER_ROLES.ELECTRICIAN, label: 'Electrician' },
  { value: USER_ROLES.PLUMBER, label: 'Plumber' },
  { value: USER_ROLES.STRUCTURAL_TECHNICIAN, label: 'Structural Technician' },
];

export const roleLabelMap = ROLE_OPTIONS.reduce((accumulator, role) => {
  accumulator[role.value] = role.label;
  return accumulator;
}, {});
