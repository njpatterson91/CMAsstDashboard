"""
PDF Merger Utility
Combines multiple individual PDF files into one merged PDF
"""
from io import BytesIO
from pathlib import Path
from typing import List
import logging
import PyPDF2

logger = logging.getLogger(__name__)


def merge_pdfs(pdf_paths: List[Path]) -> BytesIO:
    """
    Merge multiple PDF files into a single PDF.
    
    Args:
        pdf_paths: List of Path objects pointing to PDF files to merge
        
    Returns:
        BytesIO: Merged PDF as bytes
    """
    merger = PyPDF2.PdfMerger()
    
    for pdf_path in pdf_paths:
        if pdf_path.exists() and pdf_path.is_file():
            try:
                merger.append(str(pdf_path))
            except Exception as e:
                logger.warning(f"Could not merge {pdf_path}: {e}")
                continue
    
    # Write to BytesIO
    output = BytesIO()
    merger.write(output)
    merger.close()
    output.seek(0)
    
    return output
