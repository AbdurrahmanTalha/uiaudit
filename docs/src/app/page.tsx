import { redirect } from 'next/navigation';
import { DOCS_BASE_URL } from '@/constants';

const HomePage = () => redirect(DOCS_BASE_URL);

export default HomePage;
