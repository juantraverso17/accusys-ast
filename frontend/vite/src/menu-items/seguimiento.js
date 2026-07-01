import { IconCalendarStats } from '@tabler/icons-react';

const icons = { IconCalendarStats };

const seguimiento = {
  id: 'seguimiento',
  title: 'AST',
  type: 'group',
  children: [
    {
      id: 'seguimiento-mensual',
      title: 'Seguimiento Mensual',
      type: 'item',
      url: '/seguimiento',
      icon: icons.IconCalendarStats,
      breadcrumbs: false
    }
  ]
};

export default seguimiento;
