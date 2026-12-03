import fs from 'fs';
import { randomUUID } from 'crypto';

// Build the complete 350 shortlisted players registry
// Strictly adhering to:
// - Total: 350
// - Indian: 240 (16 Capped + 224 Uncapped)
// - Overseas: 110 (96 Capped + 14 Uncapped)
// - Total Capped: 112
// - Total Uncapped: 238

// Let's create the master list in a separate JSON or module for clarity and reusability.
