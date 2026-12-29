import type {Metadata} from 'next';
import EngineeringWorkspace from '@/features/engineering/Workspace';
export const metadata:Metadata={title:'Visual Engineering · Camera Lab | OraPrompt',description:'Local-first visual camera engineering workspace. هندسة المشاهد والكاميرا بصريًا.'};
export default function EngineeringPage(){return <EngineeringWorkspace/>}
