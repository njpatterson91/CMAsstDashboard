#!/bin/bash

# FastAPI Endpoint Scaffolding Script
# Creates a new endpoint with route, schema, and service files

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}🚀 FastAPI Endpoint Scaffolder${NC}\n"

# Get resource name
read -p "Resource name (singular, e.g., 'document', 'report'): " RESOURCE_NAME
if [ -z "$RESOURCE_NAME" ]; then
    echo -e "${RED}❌ Resource name cannot be empty${NC}"
    exit 1
fi

# Convert to various cases
RESOURCE_LOWER=$(echo "$RESOURCE_NAME" | tr '[:upper:]' '[:lower:]')
RESOURCE_PLURAL="${RESOURCE_LOWER}s"
RESOURCE_TITLE=$(echo "$RESOURCE_LOWER" | awk '{print toupper(substr($0,1,1)) tolower(substr($0,2))}')
RESOURCE_CLASS="${RESOURCE_TITLE}"

# Get methods
echo -e "\n${BLUE}Select HTTP methods to include:${NC}"
read -p "Include GET all? (y/n): " INCLUDE_GET_ALL
read -p "Include GET by ID? (y/n): " INCLUDE_GET_BY_ID
read -p "Include POST (create)? (y/n): " INCLUDE_POST
read -p "Include PUT (update)? (y/n): " INCLUDE_PUT
read -p "Include DELETE? (y/n): " INCLUDE_DELETE

# Ask about database model
read -p "Will this use a database model? (y/n): " USE_MODEL
if [[ "$USE_MODEL" == "y" ]]; then
    read -p "Model class name (or press enter to use '${RESOURCE_CLASS}'): " MODEL_CLASS
    MODEL_CLASS=${MODEL_CLASS:-$RESOURCE_CLASS}
fi

echo -e "\n${YELLOW}📝 Summary:${NC}"
echo "  Resource: $RESOURCE_LOWER"
echo "  Plural: $RESOURCE_PLURAL"
echo "  Class: $RESOURCE_CLASS"
echo "  Route file: app/routes/${RESOURCE_LOWER}.py"
echo "  Schema file: app/schemas/${RESOURCE_LOWER}.py"
echo ""
read -p "Continue? (y/n): " CONFIRM
if [[ "$CONFIRM" != "y" ]]; then
    echo "Cancelled"
    exit 0
fi

# Create schema file
echo -e "\n${BLUE}Creating schema file...${NC}"
cat > "app/schemas/${RESOURCE_LOWER}.py" << EOF
from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class ${RESOURCE_CLASS}Base(BaseModel):
    """Base schema for ${RESOURCE_CLASS}"""
    name: str
    description: Optional[str] = None


class ${RESOURCE_CLASS}Create(${RESOURCE_CLASS}Base):
    """Schema for creating a ${RESOURCE_CLASS}"""
    pass


class ${RESOURCE_CLASS}Update(BaseModel):
    """Schema for updating a ${RESOURCE_CLASS}"""
    name: Optional[str] = None
    description: Optional[str] = None


class ${RESOURCE_CLASS}Response(${RESOURCE_CLASS}Base):
    """Schema for ${RESOURCE_CLASS} response"""
    id: int
    date_created: datetime
    date_modified: datetime
    
    model_config = ConfigDict(from_attributes=True)
EOF

echo -e "${GREEN}✓${NC} Created app/schemas/${RESOURCE_LOWER}.py"

# Create route file
echo -e "${BLUE}Creating route file...${NC}"
cat > "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.schemas.RESOURCE_LOWER import (
    RESOURCE_CLASSCreate,
    RESOURCE_CLASSUpdate,
    RESOURCE_CLASSResponse
)
EOF_ROUTE

if [[ "$USE_MODEL" == "y" ]]; then
    cat >> "app/routes/${RESOURCE_LOWER}.py" << EOF_ROUTE
from app.models import ${MODEL_CLASS}
EOF_ROUTE
fi

cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'

router = APIRouter()

EOF_ROUTE

# Add GET all endpoint
if [[ "$INCLUDE_GET_ALL" == "y" ]]; then
    cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
@router.get("/", response_model=List[RESOURCE_CLASSResponse])
def get_all_RESOURCE_PLURAL(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get all RESOURCE_PLURAL"""
EOF_ROUTE
    if [[ "$USE_MODEL" == "y" ]]; then
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    items = db.query(MODEL_CLASS).offset(skip).limit(limit).all()
    return items
EOF_ROUTE
    else
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    # TODO: Implement logic to fetch RESOURCE_PLURAL
    return []
EOF_ROUTE
    fi
    echo "" >> "app/routes/${RESOURCE_LOWER}.py"
fi

# Add GET by ID endpoint
if [[ "$INCLUDE_GET_BY_ID" == "y" ]]; then
    cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'

@router.get("/{RESOURCE_LOWER_id}", response_model=RESOURCE_CLASSResponse)
def get_RESOURCE_LOWER(
    RESOURCE_LOWER_id: int,
    db: Session = Depends(get_db)
):
    """Get a RESOURCE_LOWER by ID"""
EOF_ROUTE
    if [[ "$USE_MODEL" == "y" ]]; then
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    item = db.query(MODEL_CLASS).filter(MODEL_CLASS.id == RESOURCE_LOWER_id).first()
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="RESOURCE_CLASS not found"
        )
    return item
EOF_ROUTE
    else
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    # TODO: Implement logic to fetch RESOURCE_LOWER by ID
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
EOF_ROUTE
    fi
    echo "" >> "app/routes/${RESOURCE_LOWER}.py"
fi

# Add POST endpoint
if [[ "$INCLUDE_POST" == "y" ]]; then
    cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'

@router.post("/", response_model=RESOURCE_CLASSResponse, status_code=status.HTTP_201_CREATED)
def create_RESOURCE_LOWER(
    RESOURCE_LOWER: RESOURCE_CLASSCreate,
    db: Session = Depends(get_db)
):
    """Create a new RESOURCE_LOWER"""
EOF_ROUTE
    if [[ "$USE_MODEL" == "y" ]]; then
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    db_item = MODEL_CLASS(**RESOURCE_LOWER.model_dump())
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return db_item
EOF_ROUTE
    else
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    # TODO: Implement logic to create RESOURCE_LOWER
    raise HTTPException(status_code=status.HTTP_501_NOT_IMPLEMENTED, detail="Not implemented")
EOF_ROUTE
    fi
    echo "" >> "app/routes/${RESOURCE_LOWER}.py"
fi

# Add PUT endpoint
if [[ "$INCLUDE_PUT" == "y" ]]; then
    cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'

@router.put("/{RESOURCE_LOWER_id}", response_model=RESOURCE_CLASSResponse)
def update_RESOURCE_LOWER(
    RESOURCE_LOWER_id: int,
    RESOURCE_LOWER_update: RESOURCE_CLASSUpdate,
    db: Session = Depends(get_db)
):
    """Update a RESOURCE_LOWER"""
EOF_ROUTE
    if [[ "$USE_MODEL" == "y" ]]; then
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    db_item = db.query(MODEL_CLASS).filter(MODEL_CLASS.id == RESOURCE_LOWER_id).first()
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="RESOURCE_CLASS not found"
        )
    
    # Update only provided fields
    update_data = RESOURCE_LOWER_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_item, field, value)
    
    db.commit()
    db.refresh(db_item)
    return db_item
EOF_ROUTE
    else
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    # TODO: Implement logic to update RESOURCE_LOWER
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
EOF_ROUTE
    fi
    echo "" >> "app/routes/${RESOURCE_LOWER}.py"
fi

# Add DELETE endpoint
if [[ "$INCLUDE_DELETE" == "y" ]]; then
    cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'

@router.delete("/{RESOURCE_LOWER_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_RESOURCE_LOWER(
    RESOURCE_LOWER_id: int,
    db: Session = Depends(get_db)
):
    """Delete a RESOURCE_LOWER"""
EOF_ROUTE
    if [[ "$USE_MODEL" == "y" ]]; then
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    db_item = db.query(MODEL_CLASS).filter(MODEL_CLASS.id == RESOURCE_LOWER_id).first()
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="RESOURCE_CLASS not found"
        )
    
    db.delete(db_item)
    db.commit()
    return None
EOF_ROUTE
    else
        cat >> "app/routes/${RESOURCE_LOWER}.py" << 'EOF_ROUTE'
    # TODO: Implement logic to delete RESOURCE_LOWER
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found")
EOF_ROUTE
    fi
fi

# Replace placeholders
sed -i.bak "s/RESOURCE_LOWER/${RESOURCE_LOWER}/g" "app/routes/${RESOURCE_LOWER}.py"
sed -i.bak "s/RESOURCE_PLURAL/${RESOURCE_PLURAL}/g" "app/routes/${RESOURCE_LOWER}.py"
sed -i.bak "s/RESOURCE_CLASS/${RESOURCE_CLASS}/g" "app/routes/${RESOURCE_LOWER}.py"
if [[ "$USE_MODEL" == "y" ]]; then
    sed -i.bak "s/MODEL_CLASS/${MODEL_CLASS}/g" "app/routes/${RESOURCE_LOWER}.py"
fi
rm "app/routes/${RESOURCE_LOWER}.py.bak"

echo -e "${GREEN}✓${NC} Created app/routes/${RESOURCE_LOWER}.py"

# Update __init__.py in schemas if it doesn't exist
if [ ! -f "app/schemas/__init__.py" ]; then
    touch "app/schemas/__init__.py"
fi

# Check if main.py needs updating
echo -e "\n${YELLOW}📋 Next steps:${NC}"
echo "1. Add the router to app/main.py:"
echo -e "   ${BLUE}from app.routes import ${RESOURCE_LOWER}${NC}"
echo -e "   ${BLUE}app.include_router(${RESOURCE_LOWER}.router, prefix=\"/api/${RESOURCE_PLURAL}\", tags=[\"${RESOURCE_PLURAL}\"])${NC}"
echo ""
echo "2. If using a database model, create it in app/models.py"
echo ""
echo "3. Customize the schemas in app/schemas/${RESOURCE_LOWER}.py"
echo ""
echo "4. Test your endpoints at http://localhost:8000/docs"
echo ""

read -p "Would you like to open main.py now? (y/n): " OPEN_MAIN
if [[ "$OPEN_MAIN" == "y" ]]; then
    echo -e "\n${BLUE}Opening main.py...${NC}"
    echo -e "${YELLOW}Add these lines:${NC}"
    echo "from app.routes import ${RESOURCE_LOWER}"
    echo "app.include_router(${RESOURCE_LOWER}.router, prefix=\"/api/${RESOURCE_PLURAL}\", tags=[\"${RESOURCE_PLURAL}\"])"
    echo ""
    if command -v code &> /dev/null; then
        code "app/main.py"
    elif [ -n "$EDITOR" ]; then
        $EDITOR "app/main.py"
    else
        echo "Please manually edit app/main.py"
    fi
fi

echo -e "\n${GREEN}✅ Endpoint scaffolding complete!${NC}"
