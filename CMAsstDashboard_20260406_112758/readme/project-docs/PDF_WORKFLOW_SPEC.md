# PDF Workflow Implementation Specification

**Status**: To Be Implemented  
**Estimated Effort**: 4-6 hours  
**Priority**: CRITICAL - Blocks main writeup workflow  
**Target File**: `frontend/src/pages/Writeups.tsx`

---

## Overview

The Writeups component needs a two-tab interface matching the original Streamlit implementation:
1. **Tab 1: Upload & Process** - Upload PDF, validate, split into individual writeups
2. **Tab 2: Enter Details** - Fill in form fields for pending writeups

---

## Tab 1: Upload & Process

### UI Components Needed

#### Section 1: Upload Area
```tsx
<TextField>
  - Label: "Select PDF file"
  - Type: file
  - Accept: .pdf
  - Help text: "Upload a PDF with writeup forms (must be even number of pages)"
  - OnChange: handlePDFSelected
</TextField>

<Button>
  - Label: "Validate PDF"
  - Variant: contained
  - OnClick: handleValidatePDF
  - Disabled until file selected
</Button>
```

#### Section 2: Validation Feedback
```tsx
<Alert>
  Shows validation results:
  - ✓ PDF is valid
  - Number of pages detected
  - Number of writeups to create (pages / 2)
  - Any validation errors
</Alert>
```

#### Section 3: Split Confirmation
```tsx
<Button>
  - Label: "Split PDF & Create Writeups"
  - Variant: contained
  - Color: primary
  - OnClick: handleSplitPDF
  - Only visible after successful validation
  - Disabled while processing
</Button>

<CircularProgress>
  - Shows while splitting
  - With progress status message
</CircularProgress>
```

#### Section 4: Success Message
```tsx
<Alert severity="success">
  - "Successfully split PDF into X writeups"
  - "Navigate to 'Enter Details' tab to fill in information"
</Alert>
```

---

### Handler Functions Needed

#### 1. `handlePDFSelected`
```typescript
const handlePDFSelected = (e: ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0]
  if (file) {
    setSelectedPDFFile(file)
    setValidationResult(null)
    setError(null)
  }
}
```

#### 2. `handleValidatePDF`
```typescript
const handleValidatePDF = async () => {
  if (!selectedPDFFile) return
  
  setLoading(true)
  try {
    // Call backend to validate PDF
    const response = await apiClient.uploadPDF(selectedPDFFile)
    
    // Response should contain:
    // - message: "PDF uploaded successfully"
    // - filename: uploaded filename
    // - page_count: number of pages
    // - status: "ready"
    
    setValidationResult({
      filename: response.data.filename,
      pageCount: response.data.page_count,
      writeupCount: response.data.page_count / 2,
      isValid: response.data.page_count % 2 === 0
    })
    
    if (response.data.page_count % 2 !== 0) {
      setError("PDF must have an even number of pages")
    } else {
      setSuccess(`PDF is valid! Will create ${response.data.page_count / 2} writeups`)
    }
  } catch (err: any) {
    setError(err.response?.data?.detail || "Failed to validate PDF")
  } finally {
    setLoading(false)
  }
}
```

#### 3. `handleSplitPDF`
```typescript
const handleSplitPDF = async () => {
  if (!validationResult?.isValid) return
  
  setLoading(true)
  try {
    // Call backend to split PDF
    // This would need a new endpoint: POST /api/writeups/split-pdf
    // Pass the temp filename from validation
    
    const response = await apiClient.post('/writeups/split-pdf', {
      pdf_filename: validationResult.filename
    })
    
    // Response should contain array of created writeup IDs
    // [{id: 1, pdf_filename: "writeup_1.pdf", ...}, ...]
    
    const createdCount = response.data.length
    setSuccess(`Successfully created ${createdCount} writeups!`)
    
    // Reload writeups list
    await loadAllData()
    
    // Reset form
    setSelectedPDFFile(null)
    setValidationResult(null)
    
  } catch (err: any) {
    setError(err.response?.data?.detail || "Failed to split PDF")
  } finally {
    setLoading(false)
  }
}
```

---

## Tab 2: Enter Details

This tab should remain largely as-is, but ensure:

### Features to Verify
- [ ] Display list of writeups with status="Draft"
- [ ] Allow filtering:
  - By status (Draft, Submitted, Pending_Board_Review, Closed)
  - By category type (Minor, Major, SIR)
- [ ] Form fields:
  - Youth selection (dropdown)
  - Incident date/time
  - Location
  - Description
  - Youth statement
  - Resident response type (select)
  - Board hearing conducted (checkbox)
  - Board hearing date
  - Board notes
  - Staff notes
  - Status (readonly or select)
- [ ] Form validation:
  - Required fields marked
  - Date validations
  - Foreign key existence checks
- [ ] Action buttons:
  - Save as Draft
  - Submit
  - Delete (with confirmation)
- [ ] Error/success messages

---

## Backend Requirements

### Existing Endpoints ✅
```
POST /api/writeups/upload-pdf
  - Uploads and validates PDF
  - Returns: {message, filename, page_count, status}

GET /api/writeups/preview/{filename}
  - Returns PDF file for preview
```

### New Endpoint Needed ⚠️
```
POST /api/writeups/split-pdf
  Request: {pdf_filename: string}
  Response: [
    {
      id: number,
      pdf_filename: string,
      status: "Draft",
      youth_id: null,
      ...
    },
    ...
  ]
  Description: Splits uploaded PDF into individual writeup records
  
  Logic:
  1. Read PDF from temp directory
  2. Split into individual 2-page PDFs
  3. Save each to writeup_pdfs directory
  4. Create Writeup database record for each
  5. Name each: writeup_{id}_{number}.pdf
  6. Return array of created writeup objects
```

### API Client Methods ✅ (Already Added)
```typescript
async uploadPDF(file: File)
async getPDFPreview(filename: string)
async getOffenseCategories(filters?: any)
async getResidentResponses()
async getBoardOutcomes()
async deleteWriteup(id: number)
```

---

## State Variables Needed

Add to component state:
```typescript
const [selectedPDFFile, setSelectedPDFFile] = useState<File | null>(null)

const [validationResult, setValidationResult] = useState<{
  filename: string
  pageCount: number
  writeupCount: number
  isValid: boolean
} | null>(null)

// Plus existing filters:
const [filterStatus, setFilterStatus] = useState<string>('all')
const [filterCategoryType, setFilterCategoryType] = useState<string>('')
```

---

## UI Structure (Pseudo-Code)

```tsx
<Box>
  <Typography variant="h4">Writeups Management</Typography>
  
  <Tabs value={activeTab} onChange={handleTabChange}>
    <Tab label="Upload & Process PDF" />
    <Tab label="Enter Writeup Details" />
  </Tabs>
  
  {activeTab === 0 && (
    <Box>
      {/* Upload & Process Tab Components */}
      <FileInput onChange={handlePDFSelected} />
      <Button onClick={handleValidatePDF}>Validate PDF</Button>
      {validationResult && <ValidationFeedback />}
      {validationResult?.isValid && (
        <Button onClick={handleSplitPDF}>Split & Create</Button>
      )}
    </Box>
  )}
  
  {activeTab === 1 && (
    <Box>
      {/* Enter Details Tab - Existing Code */}
      <Filters />
      <WriteupsList />
      <WriteupForm />
    </Box>
  )}
</Box>
```

---

## File Paths

**Frontend**: `/Users/nathan/Desktop/CMAsstDashboard/frontend/src/pages/Writeups.tsx`  
**Backend**: `/Users/nathan/Desktop/CMAsstDashboard/backend/app/routes/writeups.py`  
**Backend Utils**: `/Users/nathan/Desktop/CMAsstDashboard/backend/app/utils/pdf_handler.py`

---

## Reference Implementation

The original Streamlit implementation can be referenced at:
- **File**: `/Users/nathan/Desktop/CMAsstDashboard/pages/3_Writeups.py`
- **Lines 18-122**: Upload & Process logic
- **Lines 115-200**: Form submission logic

Note: The PDF splitting logic is already implemented in:
- **File**: `/Users/nathan/Desktop/CMAsstDashboard/backend/app/utils/pdf_handler.py`
- **Function**: `split_pdf_into_writeups()`

---

## Testing Checklist

- [ ] PDF upload accepts valid files
- [ ] PDF validation rejects odd-page PDFs
- [ ] PDF validation shows page count correctly
- [ ] Split PDF creates correct number of writeups
- [ ] Each writeup is a pending draft
- [ ] Writeups appear in Tab 2 for detail entry
- [ ] Detail form can be filled and saved
- [ ] Form validations work correctly
- [ ] Submit button changes status
- [ ] Delete removes writeup and PDFs
- [ ] No CORS errors in console
- [ ] All error messages are user-friendly

---

## Known Issues/Considerations

1. **PDF Splitting**: Backend utility `PDFHandler` can split PDFs, but may need adjustment for this workflow
2. **Database Relationships**: New writeups should link to offense_category, but don't have this on initial creation - form updates should add it
3. **File Management**: Temporary PDFs should be cleaned up after successful split
4. **Concurrency**: If multiple users upload simultaneously, need to ensure filename uniqueness
5. **Large Files**: Need to add file size validation (max ~10MB)

---

Generated: Feb 15, 2026  
Purpose: Guide for implementing PDF workflow feature
